import { createClient } from "@/utils/supabase/server";

// ============================================================
// Types
// ============================================================

export type RaportGrade = "BB" | "MB" | "BSH" | "BSB";
export type RaportStatus = "DRAFT" | "FINALIZED";
export type SemesterType = "1" | "2";

export interface RaportAspect {
  id: string;
  name: string;
  code: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  raport_indicators: RaportIndicator[];
}

export interface RaportIndicator {
  id: string;
  aspect_id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
}

export interface RaportListItem {
  id: string;
  student_id: string;
  status: RaportStatus;
  semester: SemesterType;
  student: {
    id: string;
    name: string;
    photo: string | null;
  };
  scores_count: number;
  total_indicators: number;
}

export interface RaportDetail {
  id: string;
  student_id: string;
  class_id: string;
  teacher_id: string;
  academic_year_id: string;
  semester: SemesterType;
  status: RaportStatus;
  general_notes: string | null;
  teacher_notes: string | null;
  finalized_at: string | null;
  created_at: string;
  updated_at: string;
  student: { id: string; name: string; birth_date: string | null; photo: string | null };
  class: { id: string; name: string };
  teacher: { id: string; users: { name: string } };
  academic_year: { id: string; name: string };
  scores: RaportScoreItem[];
  photos: RaportPhotoItem[];
}

export interface RaportScoreItem {
  id: string;
  raport_id: string;
  indicator_id: string;
  grade: RaportGrade | null;
  narrative: string | null;
}

export interface RaportPhotoItem {
  id: string;
  raport_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
}

export interface AttendanceSummary {
  present: number;
  sick: number;
  excused: number;
  absent: number;
  total: number;
  rate: number;
}

// ============================================================
// Read Functions
// ============================================================

/**
 * Get all active aspects with their active indicators
 */
export async function getRaportAspects(): Promise<RaportAspect[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("raport_aspects")
    .select(`
      id, name, code, description, sort_order, is_active,
      raport_indicators (
        id, aspect_id, name, sort_order, is_active
      )
    `)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (!data) return [];

  // Sort indicators within each aspect and filter active only
  return (data as unknown as RaportAspect[]).map((aspect) => ({
    ...aspect,
    raport_indicators: (aspect.raport_indicators || [])
      .filter((ind) => ind.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
  }));
}

/**
 * Get raports for a class (teacher view - list)
 */
export async function getRaportsByClass(
  teacherId: string,
  classId: string,
  academicYearId: string,
  semester: SemesterType
): Promise<RaportListItem[]> {
  const supabase = await createClient();

  // Get all students in the class
  const { data: students } = await supabase
    .from("students")
    .select("id, name, photo")
    .eq("class_id", classId)
    .order("name", { ascending: true });

  if (!students || students.length === 0) return [];

  // Get existing raports for this semester
  const { data: raports } = await supabase
    .from("raports")
    .select("id, student_id, status, semester")
    .eq("class_id", classId)
    .eq("academic_year_id", academicYearId)
    .eq("semester", semester);

  // Get total active indicators count
  const aspects = await getRaportAspects();
  const totalIndicators = aspects.reduce(
    (sum, a) => sum + a.raport_indicators.length,
    0
  );

  // Get scores count per raport
  const raportIds = (raports || []).map((r) => r.id);
  let scoresCounts: Record<string, number> = {};

  if (raportIds.length > 0) {
    const { data: scores } = await supabase
      .from("raport_scores")
      .select("raport_id, grade")
      .in("raport_id", raportIds)
      .not("grade", "is", null);

    if (scores) {
      for (const s of scores) {
        scoresCounts[s.raport_id] = (scoresCounts[s.raport_id] || 0) + 1;
      }
    }
  }

  // Map students to raport list items
  const raportMap = new Map((raports || []).map((r) => [r.student_id, r]));

  return students.map((student) => {
    const raport = raportMap.get(student.id);
    return {
      id: raport?.id || "",
      student_id: student.id,
      status: (raport?.status as RaportStatus) || ("NOT_CREATED" as unknown as RaportStatus),
      semester,
      student: {
        id: student.id,
        name: student.name,
        photo: student.photo || null,
      },
      scores_count: raport ? (scoresCounts[raport.id] || 0) : 0,
      total_indicators: totalIndicators,
    };
  });
}

/**
 * Get detailed raport by id
 */
export async function getRaportDetail(
  raportId: string
): Promise<RaportDetail | null> {
  const supabase = await createClient();

  const { data: raport } = await supabase
    .from("raports")
    .select(`
      *,
      students!raports_student_id_fkey (id, name, birth_date, photo),
      classes!raports_class_id_fkey (id, name),
      teachers!raports_teacher_id_fkey (id, users(name)),
      academic_years!raports_academic_year_id_fkey (id, name)
    `)
    .eq("id", raportId)
    .single();

  if (!raport) return null;

  // Get scores
  const { data: scores } = await supabase
    .from("raport_scores")
    .select("id, raport_id, indicator_id, grade, narrative")
    .eq("raport_id", raportId);

  // Get photos
  const { data: photos } = await supabase
    .from("raport_photos")
    .select("id, raport_id, image_url, caption, sort_order")
    .eq("raport_id", raportId)
    .order("sort_order", { ascending: true });

  const r = raport as any;

  return {
    id: r.id,
    student_id: r.student_id,
    class_id: r.class_id,
    teacher_id: r.teacher_id,
    academic_year_id: r.academic_year_id,
    semester: r.semester,
    status: r.status,
    general_notes: r.general_notes,
    teacher_notes: r.teacher_notes,
    finalized_at: r.finalized_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
    student: Array.isArray(r.students) ? r.students[0] : r.students,
    class: Array.isArray(r.classes) ? r.classes[0] : r.classes,
    teacher: Array.isArray(r.teachers) ? r.teachers[0] : r.teachers,
    academic_year: Array.isArray(r.academic_years) ? r.academic_years[0] : r.academic_years,
    scores: (scores as RaportScoreItem[]) || [],
    photos: (photos as RaportPhotoItem[]) || [],
  };
}

/**
 * Get attendance summary for a student within a date range
 */
export async function getAttendanceSummary(
  studentId: string,
  startDate: string,
  endDate: string
): Promise<AttendanceSummary> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("attendances")
    .select("status")
    .eq("student_id", studentId)
    .gte("date", startDate)
    .lte("date", endDate);

  const records = data || [];
  const present = records.filter((r) => r.status === "PRESENT").length;
  const sick = records.filter((r) => r.status === "SICK").length;
  const excused = records.filter((r) => r.status === "EXCUSED").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;
  const total = records.length;
  const rate = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;

  return { present, sick, excused, absent, total, rate };
}

// ============================================================
// Write Functions
// ============================================================

/**
 * Create raport for a single student (or return existing)
 */
export async function createOrGetRaport(
  studentId: string,
  classId: string,
  teacherId: string,
  academicYearId: string,
  semester: SemesterType
): Promise<{ id: string } | null> {
  const supabase = await createClient();

  // Check if raport already exists
  const { data: existing } = await supabase
    .from("raports")
    .select("id")
    .eq("student_id", studentId)
    .eq("academic_year_id", academicYearId)
    .eq("semester", semester)
    .maybeSingle();

  if (existing) return { id: existing.id };

  // Create new raport
  const { data: newRaport, error } = await supabase
    .from("raports")
    .insert({
      student_id: studentId,
      class_id: classId,
      teacher_id: teacherId,
      academic_year_id: academicYearId,
      semester,
      status: "DRAFT",
    })
    .select("id")
    .single();

  if (error) {
    console.error("Error creating raport:", error);
    return null;
  }

  return newRaport;
}

/**
 * Create raports for all students in a class
 */
export async function createBulkRaports(
  classId: string,
  teacherId: string,
  academicYearId: string,
  semester: SemesterType
): Promise<{ created: number; existing: number }> {
  const supabase = await createClient();

  const { data: students } = await supabase
    .from("students")
    .select("id")
    .eq("class_id", classId);

  if (!students || students.length === 0) return { created: 0, existing: 0 };

  let created = 0;
  let existing = 0;

  for (const student of students) {
    const result = await createOrGetRaport(
      student.id,
      classId,
      teacherId,
      academicYearId,
      semester
    );
    if (result) {
      // Check if it was just created or already existed
      const { data: raport } = await supabase
        .from("raports")
        .select("created_at")
        .eq("id", result.id)
        .single();

      if (raport) {
        const createdTime = new Date(raport.created_at).getTime();
        const now = Date.now();
        if (now - createdTime < 5000) {
          created++;
        } else {
          existing++;
        }
      }
    }
  }

  return { created, existing };
}

/**
 * Upsert raport scores
 */
export async function upsertRaportScores(
  raportId: string,
  scores: Array<{
    indicator_id: string;
    grade: RaportGrade | null;
    narrative: string | null;
  }>
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Check raport status - don't allow editing finalized raports
  const { data: raport } = await supabase
    .from("raports")
    .select("status")
    .eq("id", raportId)
    .single();

  if (!raport) return { success: false, error: "Raport tidak ditemukan" };
  if (raport.status === "FINALIZED")
    return { success: false, error: "Raport sudah difinalisasi" };

  // Upsert scores
  const upsertData = scores.map((s) => ({
    raport_id: raportId,
    indicator_id: s.indicator_id,
    grade: s.grade,
    narrative: s.narrative,
  }));

  const { error } = await supabase
    .from("raport_scores")
    .upsert(upsertData, { onConflict: "raport_id,indicator_id" });

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Update raport notes
 */
export async function updateRaportNotes(
  raportId: string,
  generalNotes: string | null,
  teacherNotes: string | null
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { data: raport } = await supabase
    .from("raports")
    .select("status")
    .eq("id", raportId)
    .single();

  if (!raport) return { success: false, error: "Raport tidak ditemukan" };
  if (raport.status === "FINALIZED")
    return { success: false, error: "Raport sudah difinalisasi" };

  const { error } = await supabase
    .from("raports")
    .update({ general_notes: generalNotes, teacher_notes: teacherNotes })
    .eq("id", raportId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Finalize a raport (lock it)
 */
export async function finalizeRaport(
  raportId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("raports")
    .update({
      status: "FINALIZED",
      finalized_at: new Date().toISOString(),
    })
    .eq("id", raportId)
    .eq("status", "DRAFT");

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Unfinalize a raport (admin only - unlock)
 */
export async function unfinalizeRaport(
  raportId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("raports")
    .update({
      status: "DRAFT",
      finalized_at: null,
    })
    .eq("id", raportId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Get raports for parent's children (finalized only)
 */
export async function getParentRaports(userId: string) {
  const supabase = await createClient();

  // Get parent id
  const { data: parent } = await supabase
    .from("parents")
    .select("id")
    .eq("user_id", userId)
    .single();

  if (!parent) return [];

  // Get children ids
  const { data: links } = await supabase
    .from("student_parents")
    .select("student_id")
    .eq("parent_id", parent.id);

  const childIds = (links || []).map((l) => l.student_id);
  if (childIds.length === 0) return [];

  const { data: raports } = await supabase
    .from("raports")
    .select(`
      id, semester, status, finalized_at,
      students!raports_student_id_fkey (id, name),
      classes!raports_class_id_fkey (name),
      teachers!raports_teacher_id_fkey (users(name)),
      academic_years!raports_academic_year_id_fkey (name)
    `)
    .in("student_id", childIds)
    .eq("status", "FINALIZED")
    .order("finalized_at", { ascending: false });

  return (raports || []).map((r: any) => ({
    id: r.id,
    semester: r.semester,
    status: r.status,
    finalized_at: r.finalized_at,
    student_name: Array.isArray(r.students) ? r.students[0]?.name : r.students?.name,
    student_id: Array.isArray(r.students) ? r.students[0]?.id : r.students?.id,
    class_name: Array.isArray(r.classes) ? r.classes[0]?.name : r.classes?.name,
    teacher_name: (() => {
      const teacher = Array.isArray(r.teachers) ? r.teachers[0] : r.teachers;
      const users = teacher?.users;
      return Array.isArray(users) ? users[0]?.name : users?.name;
    })(),
    academic_year: Array.isArray(r.academic_years) ? r.academic_years[0]?.name : r.academic_years?.name,
  }));
}

// ============================================================
// Photo Functions
// ============================================================

/**
 * Add photo to a raport
 */
export async function addRaportPhoto(
  raportId: string,
  imageUrl: string,
  caption?: string
): Promise<{ success: boolean; data?: RaportPhotoItem; error?: string }> {
  const supabase = await createClient();

  // Check raport status
  const { data: raport } = await supabase
    .from("raports")
    .select("status")
    .eq("id", raportId)
    .single();

  if (!raport) return { success: false, error: "Raport tidak ditemukan" };
  if (raport.status === "FINALIZED")
    return { success: false, error: "Raport sudah difinalisasi" };

  const { count } = await supabase
    .from("raport_photos")
    .select("*", { count: "exact", head: true })
    .eq("raport_id", raportId);

  const sortOrder = (count || 0) + 1;

  const { data, error } = await supabase
    .from("raport_photos")
    .insert({
      raport_id: raportId,
      image_url: imageUrl,
      caption: caption || null,
      sort_order: sortOrder,
    })
    .select("id, raport_id, image_url, caption, sort_order")
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, data: data as RaportPhotoItem };
}

/**
 * Delete a photo from a raport
 */
export async function deleteRaportPhoto(
  photoId: string
): Promise<{ success: boolean; imageUrl?: string; error?: string }> {
  const supabase = await createClient();

  // Get photo details first
  const { data: photo } = await supabase
    .from("raport_photos")
    .select("id, raport_id, image_url")
    .eq("id", photoId)
    .single();

  if (!photo) return { success: false, error: "Foto tidak ditemukan" };

  // Check raport status
  const { data: raport } = await supabase
    .from("raports")
    .select("status")
    .eq("id", photo.raport_id)
    .single();

  if (raport?.status === "FINALIZED")
    return { success: false, error: "Raport sudah difinalisasi" };

  const { error } = await supabase
    .from("raport_photos")
    .delete()
    .eq("id", photoId);

  if (error) return { success: false, error: error.message };
  return { success: true, imageUrl: photo.image_url };
}

/**
 * Update photo caption
 */
export async function updateRaportPhotoCaption(
  photoId: string,
  caption: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("raport_photos")
    .update({ caption })
    .eq("id", photoId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ============================================================
// Admin Raport Overview Functions
// ============================================================

export interface AdminClassRaportSummary {
  class_id: string;
  class_name: string;
  teacher_name: string;
  total_students: number;
  finalized_count: number;
  draft_count: number;
  not_created_count: number;
}

export async function getAdminRaportOverview(
  semester: SemesterType
): Promise<{
  academicYear: { id: string; name: string } | null;
  classes: AdminClassRaportSummary[];
  totalStudents: number;
  totalFinalized: number;
  totalDraft: number;
  totalNotCreated: number;
}> {
  const supabase = await createClient();

  const { data: academicYear } = await supabase
    .from("academic_years")
    .select("id, name")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!academicYear) {
    return {
      academicYear: null,
      classes: [],
      totalStudents: 0,
      totalFinalized: 0,
      totalDraft: 0,
      totalNotCreated: 0,
    };
  }

  // Get all classes
  const { data: classes } = await supabase
    .from("classes")
    .select(`
      id, name,
      teachers!classes_teacher_id_fkey (users(name))
    `)
    .order("name", { ascending: true });

  if (!classes || classes.length === 0) {
    return {
      academicYear,
      classes: [],
      totalStudents: 0,
      totalFinalized: 0,
      totalDraft: 0,
      totalNotCreated: 0,
    };
  }

  // Get all students and raports for active academic year
  const classSummaries: AdminClassRaportSummary[] = [];
  let totalStudents = 0;
  let totalFinalized = 0;
  let totalDraft = 0;
  let totalNotCreated = 0;

  for (const c of classes) {
    const teacherName = (() => {
      const cls = c as any;
      const teacher = Array.isArray(cls.teachers) ? cls.teachers[0] : cls.teachers;
      const users = teacher?.users;
      return (Array.isArray(users) ? users[0]?.name : users?.name) || "Belum ditentukan";
    })();

    // Count students
    const { count: studentCount } = await supabase
      .from("students")
      .select("*", { count: "exact", head: true })
      .eq("class_id", c.id);

    const totalInClass = studentCount || 0;
    totalStudents += totalInClass;

    // Get raports
    const { data: raports } = await supabase
      .from("raports")
      .select("status")
      .eq("class_id", c.id)
      .eq("academic_year_id", academicYear.id)
      .eq("semester", semester);

    const finalizedCount = (raports || []).filter((r) => r.status === "FINALIZED").length;
    const draftCount = (raports || []).filter((r) => r.status === "DRAFT").length;
    const notCreatedCount = Math.max(0, totalInClass - (raports || []).length);

    totalFinalized += finalizedCount;
    totalDraft += draftCount;
    totalNotCreated += notCreatedCount;

    classSummaries.push({
      class_id: c.id,
      class_name: c.name,
      teacher_name: teacherName,
      total_students: totalInClass,
      finalized_count: finalizedCount,
      draft_count: draftCount,
      not_created_count: notCreatedCount,
    });
  }

  return {
    academicYear,
    classes: classSummaries,
    totalStudents,
    totalFinalized,
    totalDraft,
    totalNotCreated,
  };
}

/**
 * Admin: Get raports for a specific class
 */
export async function getAdminRaportsByClass(
  classId: string,
  academicYearId: string,
  semester: SemesterType
): Promise<RaportListItem[]> {
  const supabase = await createClient();

  // Get all students in the class
  const { data: students } = await supabase
    .from("students")
    .select("id, name, photo")
    .eq("class_id", classId)
    .order("name", { ascending: true });

  if (!students || students.length === 0) return [];

  // Get raports
  const { data: raports } = await supabase
    .from("raports")
    .select("id, student_id, status, semester")
    .eq("class_id", classId)
    .eq("academic_year_id", academicYearId)
    .eq("semester", semester);

  const aspects = await getRaportAspects();
  const totalIndicators = aspects.reduce(
    (sum, a) => sum + a.raport_indicators.length,
    0
  );

  const raportIds = (raports || []).map((r) => r.id);
  let scoresCounts: Record<string, number> = {};

  if (raportIds.length > 0) {
    const { data: scores } = await supabase
      .from("raport_scores")
      .select("raport_id, grade")
      .in("raport_id", raportIds)
      .not("grade", "is", null);

    if (scores) {
      for (const s of scores) {
        scoresCounts[s.raport_id] = (scoresCounts[s.raport_id] || 0) + 1;
      }
    }
  }

  const raportMap = new Map((raports || []).map((r) => [r.student_id, r]));

  return students.map((student) => {
    const raport = raportMap.get(student.id);
    return {
      id: raport?.id || "",
      student_id: student.id,
      status: (raport?.status as RaportStatus) || ("NOT_CREATED" as unknown as RaportStatus),
      semester,
      student: {
        id: student.id,
        name: student.name,
        photo: student.photo || null,
      },
      scores_count: raport ? (scoresCounts[raport.id] || 0) : 0,
      total_indicators: totalIndicators,
    };
  });
}

// ============================================================
// Aspect & Indicator Admin Management
// ============================================================

export async function getAllAspectsWithAllIndicators(): Promise<RaportAspect[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("raport_aspects")
    .select(`
      id, name, code, description, sort_order, is_active,
      raport_indicators (
        id, aspect_id, name, sort_order, is_active
      )
    `)
    .order("sort_order", { ascending: true });

  if (!data) return [];

  return (data as unknown as RaportAspect[]).map((aspect) => ({
    ...aspect,
    raport_indicators: (aspect.raport_indicators || []).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }));
}

export async function createRaportIndicator(
  aspectId: string,
  name: string
): Promise<{ success: boolean; data?: RaportIndicator; error?: string }> {
  const supabase = await createClient();

  const { count } = await supabase
    .from("raport_indicators")
    .select("*", { count: "exact", head: true })
    .eq("aspect_id", aspectId);

  const sortOrder = (count || 0) + 1;

  const { data, error } = await supabase
    .from("raport_indicators")
    .insert({
      aspect_id: aspectId,
      name,
      sort_order: sortOrder,
      is_active: true,
    })
    .select("id, aspect_id, name, sort_order, is_active")
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, data: data as RaportIndicator };
}

export async function updateRaportIndicator(
  indicatorId: string,
  name: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("raport_indicators")
    .update({ name, is_active: isActive })
    .eq("id", indicatorId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function deleteRaportIndicator(
  indicatorId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("raport_indicators")
    .delete()
    .eq("id", indicatorId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ============================================================
// Leger Nilai (Class Report Card Tabulation)
// ============================================================

export interface LegerStudentRow {
  student_id: string;
  student_name: string;
  status: string;
  scores: Record<string, string>;
  attendance: AttendanceSummary;
}

export interface ClassLegerData {
  className: string;
  teacherName: string;
  academicYearName: string;
  semester: SemesterType;
  aspects: RaportAspect[];
  students: LegerStudentRow[];
}

export async function getClassLegerData(
  classId: string,
  semester: SemesterType
): Promise<ClassLegerData | null> {
  const supabase = await createClient();

  // 1. Get class & teacher
  const { data: classData } = await supabase
    .from("classes")
    .select(`
      id, name,
      teachers!classes_teacher_id_fkey (users(name))
    `)
    .eq("id", classId)
    .single();

  if (!classData) return null;

  const teacherName = (() => {
    const cls = classData as any;
    const teacher = Array.isArray(cls.teachers) ? cls.teachers[0] : cls.teachers;
    const users = teacher?.users;
    return (Array.isArray(users) ? users[0]?.name : users?.name) || "Guru Kelas";
  })();

  // 2. Get active academic year
  const { data: academicYear } = await supabase
    .from("academic_years")
    .select("id, name")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!academicYear) return null;

  // 3. Get aspects
  const aspects = await getRaportAspects();

  // 4. Get students
  const { data: students } = await supabase
    .from("students")
    .select("id, name")
    .eq("class_id", classId)
    .order("name", { ascending: true });

  if (!students || students.length === 0) {
    return {
      className: classData.name,
      teacherName,
      academicYearName: academicYear.name,
      semester,
      aspects,
      students: [],
    };
  }

  // 5. Get raports
  const { data: raports } = await supabase
    .from("raports")
    .select("id, student_id, status")
    .eq("class_id", classId)
    .eq("academic_year_id", academicYear.id)
    .eq("semester", semester);

  const raportMap = new Map((raports || []).map((r) => [r.student_id, r]));
  const raportIds = (raports || []).map((r) => r.id);

  // 6. Get all scores
  const scoresByRaport: Record<string, Record<string, string>> = {};
  if (raportIds.length > 0) {
    const { data: scoreRecords } = await supabase
      .from("raport_scores")
      .select("raport_id, indicator_id, grade")
      .in("raport_id", raportIds);

    if (scoreRecords) {
      for (const s of scoreRecords) {
        if (!scoresByRaport[s.raport_id]) scoresByRaport[s.raport_id] = {};
        if (s.grade) scoresByRaport[s.raport_id][s.indicator_id] = s.grade;
      }
    }
  }

  // 7. Calculate date range for attendance
  const years = academicYear.name.split("/").map(Number);
  const startYear = years[0] || new Date().getFullYear();
  let startDate: string;
  let endDate: string;

  if (semester === "1") {
    startDate = `${startYear}-07-01`;
    endDate = `${startYear}-12-31`;
  } else {
    startDate = `${startYear + 1}-01-01`;
    endDate = `${startYear + 1}-06-30`;
  }

  // 8. Build student rows
  const studentRows: LegerStudentRow[] = [];

  for (const st of students) {
    const r = raportMap.get(st.id);
    const scores = r ? scoresByRaport[r.id] || {} : {};
    const attendance = await getAttendanceSummary(st.id, startDate, endDate);

    studentRows.push({
      student_id: st.id,
      student_name: st.name,
      status: r?.status || "NOT_CREATED",
      scores,
      attendance,
    });
  }

  return {
    className: classData.name,
    teacherName,
    academicYearName: academicYear.name,
    semester,
    aspects,
    students: studentRows,
  };
}


