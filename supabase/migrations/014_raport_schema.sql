-- ============================================================
-- Migration: 014_raport_schema
-- Description: Student Report Card (Raport) feature
-- ============================================================

-- 1. Enum untuk skala penilaian
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'raport_grade') THEN
        CREATE TYPE public.raport_grade AS ENUM ('BB', 'MB', 'BSH', 'BSB');
    END IF;
END$$;

-- 2. Enum untuk status raport
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'raport_status') THEN
        CREATE TYPE public.raport_status AS ENUM ('DRAFT', 'FINALIZED');
    END IF;
END$$;

-- 3. Enum untuk semester
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'semester_type') THEN
        CREATE TYPE public.semester_type AS ENUM ('1', '2');
    END IF;
END$$;

-- 4. Master aspek penilaian (configurable by admin)
CREATE TABLE IF NOT EXISTS public.raport_aspects (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  code        TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Indikator per aspek
CREATE TABLE IF NOT EXISTS public.raport_indicators (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  aspect_id   UUID NOT NULL REFERENCES public.raport_aspects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Raport per siswa per semester
CREATE TABLE IF NOT EXISTS public.raports (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id        UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id          UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id        UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  academic_year_id  UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  semester          public.semester_type NOT NULL,
  status            public.raport_status NOT NULL DEFAULT 'DRAFT',
  general_notes     TEXT,
  teacher_notes     TEXT,
  finalized_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, academic_year_id, semester)
);

-- 7. Penilaian per indikator per raport
CREATE TABLE IF NOT EXISTS public.raport_scores (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  raport_id     UUID NOT NULL REFERENCES public.raports(id) ON DELETE CASCADE,
  indicator_id  UUID NOT NULL REFERENCES public.raport_indicators(id) ON DELETE CASCADE,
  grade         public.raport_grade,
  narrative     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(raport_id, indicator_id)
);

-- 8. Foto pilihan untuk raport
CREATE TABLE IF NOT EXISTS public.raport_photos (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  raport_id   UUID NOT NULL REFERENCES public.raports(id) ON DELETE CASCADE,
  image_url   TEXT NOT NULL,
  caption     TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_raport_aspects_sort ON public.raport_aspects(sort_order);
CREATE INDEX IF NOT EXISTS idx_raport_indicators_aspect ON public.raport_indicators(aspect_id);
CREATE INDEX IF NOT EXISTS idx_raports_student ON public.raports(student_id);
CREATE INDEX IF NOT EXISTS idx_raports_class ON public.raports(class_id);
CREATE INDEX IF NOT EXISTS idx_raports_teacher ON public.raports(teacher_id);
CREATE INDEX IF NOT EXISTS idx_raports_year_semester ON public.raports(academic_year_id, semester);
CREATE INDEX IF NOT EXISTS idx_raport_scores_raport ON public.raport_scores(raport_id);
CREATE INDEX IF NOT EXISTS idx_raport_photos_raport ON public.raport_photos(raport_id);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER trigger_raports_updated_at
  BEFORE UPDATE ON public.raports
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_raport_scores_updated_at
  BEFORE UPDATE ON public.raport_scores
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE public.raport_aspects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raport_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raport_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raport_photos ENABLE ROW LEVEL SECURITY;

-- raport_aspects: readable by all authenticated, managed by admin
CREATE POLICY "Aspects: readable by all authenticated"
  ON public.raport_aspects FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Aspects: admins can manage"
  ON public.raport_aspects FOR ALL USING (public.get_user_role() = 'ADMIN');

-- raport_indicators: readable by all authenticated, managed by admin
CREATE POLICY "Indicators: readable by all authenticated"
  ON public.raport_indicators FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Indicators: admins can manage"
  ON public.raport_indicators FOR ALL USING (public.get_user_role() = 'ADMIN');

-- raports: admin manage all, teacher own, parent read finalized own children
CREATE POLICY "Raports: admins can manage all"
  ON public.raports FOR ALL USING (public.get_user_role() = 'ADMIN');
CREATE POLICY "Raports: teachers can manage own"
  ON public.raports FOR ALL USING (teacher_id = public.get_teacher_id());
CREATE POLICY "Raports: parents can read finalized for own children"
  ON public.raports FOR SELECT USING (
    status = 'FINALIZED' AND
    student_id IN (
      SELECT student_id FROM public.student_parents
      WHERE parent_id = public.get_parent_id()
    )
  );

-- raport_scores
CREATE POLICY "Scores: admins can manage all"
  ON public.raport_scores FOR ALL USING (public.get_user_role() = 'ADMIN');
CREATE POLICY "Scores: teachers can manage own raport scores"
  ON public.raport_scores FOR ALL USING (
    EXISTS (SELECT 1 FROM public.raports r
      WHERE r.id = raport_scores.raport_id
      AND r.teacher_id = public.get_teacher_id())
  );
CREATE POLICY "Scores: parents can read finalized raport scores"
  ON public.raport_scores FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raports r
      WHERE r.id = raport_scores.raport_id
      AND r.status = 'FINALIZED'
      AND r.student_id IN (
        SELECT student_id FROM public.student_parents
        WHERE parent_id = public.get_parent_id()
      ))
  );

-- raport_photos
CREATE POLICY "Photos: admins can manage all"
  ON public.raport_photos FOR ALL USING (public.get_user_role() = 'ADMIN');
CREATE POLICY "Photos: teachers can manage own raport photos"
  ON public.raport_photos FOR ALL USING (
    EXISTS (SELECT 1 FROM public.raports r
      WHERE r.id = raport_photos.raport_id
      AND r.teacher_id = public.get_teacher_id())
  );
CREATE POLICY "Photos: parents can read finalized raport photos"
  ON public.raport_photos FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.raports r
      WHERE r.id = raport_photos.raport_id
      AND r.status = 'FINALIZED'
      AND r.student_id IN (
        SELECT student_id FROM public.student_parents
        WHERE parent_id = public.get_parent_id()
      ))
  );

-- ============================================================
-- Seed Data: Default 6 Aspek Perkembangan PAUD
-- ============================================================

INSERT INTO public.raport_aspects (name, code, description, sort_order) VALUES
('Nilai Agama & Moral', 'NAM', 'Perkembangan nilai-nilai agama dan moral', 1),
('Fisik Motorik', 'FM', 'Perkembangan fisik motorik kasar dan halus', 2),
('Kognitif', 'KOG', 'Perkembangan kemampuan berpikir', 3),
('Bahasa', 'BHS', 'Perkembangan kemampuan bahasa dan literasi', 4),
('Sosial-Emosional', 'SE', 'Perkembangan sosial dan emosional', 5),
('Seni', 'SN', 'Perkembangan kemampuan seni dan kreativitas', 6)
ON CONFLICT (code) DO NOTHING;

-- Default indicators
INSERT INTO public.raport_indicators (aspect_id, name, sort_order) VALUES
-- NAM
((SELECT id FROM public.raport_aspects WHERE code='NAM'), 'Mengenal agama yang dianut', 1),
((SELECT id FROM public.raport_aspects WHERE code='NAM'), 'Mengucapkan doa sebelum dan sesudah kegiatan', 2),
((SELECT id FROM public.raport_aspects WHERE code='NAM'), 'Menunjukkan perilaku sopan dan santun', 3),
-- Fisik Motorik
((SELECT id FROM public.raport_aspects WHERE code='FM'), 'Melakukan gerakan tubuh secara terkoordinasi', 1),
((SELECT id FROM public.raport_aspects WHERE code='FM'), 'Melakukan kegiatan motorik halus', 2),
((SELECT id FROM public.raport_aspects WHERE code='FM'), 'Mengenal kebersihan dan kesehatan diri', 3),
-- Kognitif
((SELECT id FROM public.raport_aspects WHERE code='KOG'), 'Mengenal konsep bilangan', 1),
((SELECT id FROM public.raport_aspects WHERE code='KOG'), 'Mengenal bentuk geometri', 2),
((SELECT id FROM public.raport_aspects WHERE code='KOG'), 'Menunjukkan kemampuan memecahkan masalah', 3),
-- Bahasa
((SELECT id FROM public.raport_aspects WHERE code='BHS'), 'Memahami cerita yang dibacakan', 1),
((SELECT id FROM public.raport_aspects WHERE code='BHS'), 'Mengungkapkan bahasa secara verbal', 2),
((SELECT id FROM public.raport_aspects WHERE code='BHS'), 'Mengenal huruf dan keaksaraan awal', 3),
-- Sosial Emosional
((SELECT id FROM public.raport_aspects WHERE code='SE'), 'Menunjukkan sikap mandiri', 1),
((SELECT id FROM public.raport_aspects WHERE code='SE'), 'Bermain bersama teman', 2),
((SELECT id FROM public.raport_aspects WHERE code='SE'), 'Menunjukkan rasa empati', 3),
-- Seni
((SELECT id FROM public.raport_aspects WHERE code='SN'), 'Menampilkan karya seni', 1),
((SELECT id FROM public.raport_aspects WHERE code='SN'), 'Bernyanyi dan bergerak mengikuti irama', 2),
((SELECT id FROM public.raport_aspects WHERE code='SN'), 'Mengekspresikan diri melalui seni', 3);

-- ============================================================
-- END OF MIGRATION
-- ============================================================
