"use server";

import { createClient } from "@/utils/supabase/server";
import {
  getRaportAspects,
  getRaportsByClass,
  getRaportDetail,
  getAttendanceSummary,
  createBulkRaports,
  createOrGetRaport,
  upsertRaportScores,
  updateRaportNotes,
  finalizeRaport,
  unfinalizeRaport,
  getParentRaports,
  addRaportPhoto,
  deleteRaportPhoto,
  updateRaportPhotoCaption,
  getAdminRaportOverview,
  getAdminRaportsByClass,
  getAllAspectsWithAllIndicators,
  createRaportIndicator,
  updateRaportIndicator,
  deleteRaportIndicator,
  getClassLegerData,
  type RaportGrade,
  type SemesterType,
  type RaportAspect,
  type RaportIndicator,
  type RaportListItem,
  type RaportDetail,
  type AttendanceSummary,
  type RaportPhotoItem,
  type AdminClassRaportSummary,
  type ClassLegerData,
} from "@/services/raport";
import { uploadActivityPhoto, deleteActivityPhoto } from "@/utils/supabase/storage";

// ============================================================
// Teacher Actions
// ============================================================

export async function fetchRaportAspects(): Promise<{
  data?: RaportAspect[];
  error?: string;
}> {
  try {
    const data = await getRaportAspects();
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchRaportsByClass(
  semester: SemesterType
): Promise<{ data?: RaportListItem[]; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    // Get teacher id
    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (!teacher) return { error: "Teacher not found" };

    // Get class
    const { data: classData } = await supabase
      .from("classes")
      .select("id, academic_year_id:academic_years!inner(id)")
      .or(
        `teacher_id.eq.${teacher.id},assistant_teacher_id.eq.${teacher.id}`
      )
      .limit(1)
      .maybeSingle();
    if (!classData) return { error: "Class not found" };

    // Get active academic year
    const { data: academicYear } = await supabase
      .from("academic_years")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (!academicYear) return { error: "No active academic year" };

    const data = await getRaportsByClass(
      teacher.id,
      classData.id,
      academicYear.id,
      semester
    );
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchTeacherClassInfo(): Promise<{
  data?: {
    classId: string;
    className: string;
    teacherId: string;
    academicYearId: string;
    academicYearName: string;
    studentCount: number;
  };
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (!teacher) return { error: "Teacher not found" };

    const { data: classData } = await supabase
      .from("classes")
      .select("id, name")
      .or(
        `teacher_id.eq.${teacher.id},assistant_teacher_id.eq.${teacher.id}`
      )
      .limit(1)
      .maybeSingle();
    if (!classData) return { error: "Class not found" };

    const { data: academicYear } = await supabase
      .from("academic_years")
      .select("id, name")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (!academicYear) return { error: "No active academic year" };

    const { count } = await supabase
      .from("students")
      .select("*", { count: "exact", head: true })
      .eq("class_id", classData.id);

    return {
      data: {
        classId: classData.id,
        className: classData.name,
        teacherId: teacher.id,
        academicYearId: academicYear.id,
        academicYearName: academicYear.name,
        studentCount: count || 0,
      },
    };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function actionCreateBulkRaports(
  semester: SemesterType
): Promise<{ data?: { created: number; existing: number }; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (!teacher) return { error: "Teacher not found" };

    const { data: classData } = await supabase
      .from("classes")
      .select("id")
      .or(
        `teacher_id.eq.${teacher.id},assistant_teacher_id.eq.${teacher.id}`
      )
      .limit(1)
      .maybeSingle();
    if (!classData) return { error: "Class not found" };

    const { data: academicYear } = await supabase
      .from("academic_years")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (!academicYear) return { error: "No active academic year" };

    const result = await createBulkRaports(
      classData.id,
      teacher.id,
      academicYear.id,
      semester
    );
    return { data: result };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function actionCreateOrGetRaport(
  studentId: string,
  semester: SemesterType
): Promise<{ data?: { id: string }; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (!teacher) return { error: "Teacher not found" };

    const { data: classData } = await supabase
      .from("classes")
      .select("id")
      .or(
        `teacher_id.eq.${teacher.id},assistant_teacher_id.eq.${teacher.id}`
      )
      .limit(1)
      .maybeSingle();
    if (!classData) return { error: "Class not found" };

    const { data: academicYear } = await supabase
      .from("academic_years")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (!academicYear) return { error: "No active academic year" };

    const result = await createOrGetRaport(
      studentId,
      classData.id,
      teacher.id,
      academicYear.id,
      semester
    );

    if (!result) return { error: "Gagal membuat raport" };
    return { data: result };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchRaportDetail(
  raportId: string
): Promise<{ data?: RaportDetail; error?: string }> {
  try {
    const data = await getRaportDetail(raportId);
    if (!data) return { error: "Raport tidak ditemukan" };
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function actionSaveScores(
  raportId: string,
  scores: Array<{
    indicator_id: string;
    grade: RaportGrade | null;
    narrative: string | null;
  }>
): Promise<{ success: boolean; error?: string }> {
  try {
    return await upsertRaportScores(raportId, scores);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionSaveNotes(
  raportId: string,
  generalNotes: string | null,
  teacherNotes: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    return await updateRaportNotes(raportId, generalNotes, teacherNotes);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionFinalizeRaport(
  raportId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    return await finalizeRaport(raportId);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionUnfinalizeRaport(
  raportId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    return await unfinalizeRaport(raportId);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function fetchAttendanceSummary(
  studentId: string,
  semester: SemesterType,
  academicYearName: string
): Promise<{ data?: AttendanceSummary; error?: string }> {
  try {
    // Parse academic year name (e.g., "2025/2026") to date range
    const years = academicYearName.split("/").map(Number);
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

    const data = await getAttendanceSummary(studentId, startDate, endDate);
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

// ============================================================
// Parent Actions
// ============================================================

export async function fetchParentRaports(): Promise<{
  data?: Awaited<ReturnType<typeof getParentRaports>>;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const data = await getParentRaports(user.id);
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchParentRaportDetail(
  raportId: string
): Promise<{ data?: RaportDetail; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const data = await getRaportDetail(raportId);
    if (!data) return { error: "Raport tidak ditemukan" };
    if (data.status !== "FINALIZED")
      return { error: "Raport belum difinalisasi" };

    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

// ============================================================
// Photo Actions
// ============================================================

export async function actionUploadRaportPhoto(
  formData: FormData
): Promise<{ success: boolean; data?: RaportPhotoItem; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Unauthorized" };

    const raportId = formData.get("raportId") as string;
    const file = formData.get("file") as File | null;
    const caption = (formData.get("caption") as string) || "";

    if (!raportId || !file || file.size === 0) {
      return { success: false, error: "Foto dan ID raport harus diisi" };
    }

    // Upload to activities bucket
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `raport/${raportId}/${fileName}`;

    const { url, error: uploadErr } = await uploadActivityPhoto(file, filePath);
    if (uploadErr || !url) {
      return { success: false, error: uploadErr || "Gagal mengunggah foto" };
    }

    return await addRaportPhoto(raportId, url, caption);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionDeleteRaportPhoto(
  photoId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await deleteRaportPhoto(photoId);
    if (res.success && res.imageUrl) {
      try {
        const parts = res.imageUrl.split("/activities/");
        if (parts.length > 1) {
          await deleteActivityPhoto(parts[1]);
        }
      } catch {
        // Silently continue if storage deletion fails
      }
    }
    return res;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionUpdateRaportPhotoCaption(
  photoId: string,
  caption: string
): Promise<{ success: boolean; error?: string }> {
  try {
    return await updateRaportPhotoCaption(photoId, caption);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

// ============================================================
// Admin Raport Actions
// ============================================================

export async function fetchAdminRaportOverview(
  semester: SemesterType
): Promise<{
  data?: Awaited<ReturnType<typeof getAdminRaportOverview>>;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const data = await getAdminRaportOverview(semester);
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchAdminRaportsByClass(
  classId: string,
  semester: SemesterType
): Promise<{ data?: RaportListItem[]; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data: academicYear } = await supabase
      .from("academic_years")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (!academicYear) return { error: "Tahun ajaran aktif tidak ditemukan" };

    const data = await getAdminRaportsByClass(
      classId,
      academicYear.id,
      semester
    );
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

// ============================================================
// Aspect & Indicator Management Actions
// ============================================================

export async function fetchAdminAllAspects(): Promise<{
  data?: RaportAspect[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const data = await getAllAspectsWithAllIndicators();
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function actionCreateIndicator(
  aspectId: string,
  name: string
): Promise<{ success: boolean; data?: RaportIndicator; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Unauthorized" };

    return await createRaportIndicator(aspectId, name);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionUpdateIndicator(
  indicatorId: string,
  name: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Unauthorized" };

    return await updateRaportIndicator(indicatorId, name, isActive);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

export async function actionDeleteIndicator(
  indicatorId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Unauthorized" };

    return await deleteRaportIndicator(indicatorId);
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan",
    };
  }
}

// ============================================================
// Leger Actions
// ============================================================

export async function fetchClassLeger(
  classId: string,
  semester: SemesterType
): Promise<{ data?: ClassLegerData; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const data = await getClassLegerData(classId, semester);
    if (!data) return { error: "Data leger tidak ditemukan" };
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}

export async function fetchTeacherClassLeger(
  semester: SemesterType
): Promise<{ data?: ClassLegerData; error?: string }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (!teacher) return { error: "Teacher not found" };

    const { data: classData } = await supabase
      .from("classes")
      .select("id")
      .or(`teacher_id.eq.${teacher.id},assistant_teacher_id.eq.${teacher.id}`)
      .limit(1)
      .maybeSingle();
    if (!classData) return { error: "Class not found" };

    const data = await getClassLegerData(classData.id, semester);
    if (!data) return { error: "Data leger tidak ditemukan" };
    return { data };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Terjadi kesalahan" };
  }
}


