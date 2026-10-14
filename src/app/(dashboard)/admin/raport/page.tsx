"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  Users,
  CheckCircle,
  AlertCircle,
  Clock,
  ChevronRight,
  ArrowLeft,
  Unlock,
  Printer,
  Eye,
  Loader2,
  Calendar,
  BookOpen,
  FileSpreadsheet,
  Sliders,
} from "lucide-react";
import {
  fetchAdminRaportOverview,
  fetchAdminRaportsByClass,
  actionUnfinalizeRaport,
  fetchClassLeger,
} from "@/app/actions/raport";
import type {
  SemesterType,
  AdminClassRaportSummary,
  RaportListItem,
} from "@/services/raport";
import { exportLegerToExcel } from "@/utils/exportLegerExcel";

export default function AdminRaportMonitoringPage() {
  const router = useRouter();
  const [semester, setSemester] = useState<SemesterType>("1");
  const [overview, setOverview] = useState<{
    academicYear: { id: string; name: string } | null;
    classes: AdminClassRaportSummary[];
    totalStudents: number;
    totalFinalized: number;
    totalDraft: number;
    totalNotCreated: number;
  } | null>(null);

  const [selectedClass, setSelectedClass] = useState<AdminClassRaportSummary | null>(null);
  const [classStudents, setClassStudents] = useState<RaportListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [unfinalizingId, setUnfinalizingId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadOverview();
  }, [semester]);

  const loadOverview = async () => {
    setIsLoading(true);
    setSelectedClass(null);
    const res = await fetchAdminRaportOverview(semester);
    if (res.data) {
      setOverview(res.data);
    }
    setIsLoading(false);
  };

  const handleSelectClass = async (c: AdminClassRaportSummary) => {
    setSelectedClass(c);
    setIsLoadingStudents(true);
    const res = await fetchAdminRaportsByClass(c.class_id, semester);
    if (res.data) {
      setClassStudents(res.data);
    }
    setIsLoadingStudents(false);
  };

  const handleUnfinalize = async (raportId: string, studentName: string) => {
    const confirm = window.confirm(
      `Buka kunci raport untuk ${studentName}? Status raport akan kembali menjadi DRAFT sehingga guru dapat mengedit kembali.`
    );
    if (!confirm) return;

    setUnfinalizingId(raportId);
    const res = await actionUnfinalizeRaport(raportId);
    if (res.success) {
      // Refresh students in current class
      if (selectedClass) {
        const studentRes = await fetchAdminRaportsByClass(selectedClass.class_id, semester);
        if (studentRes.data) setClassStudents(studentRes.data);
      }
      // Refresh overview
      const overviewRes = await fetchAdminRaportOverview(semester);
      if (overviewRes.data) setOverview(overviewRes.data);
    } else {
      alert(res.error || "Gagal membuka kunci raport");
    }
    setUnfinalizingId(null);
  };

  const handleExportLeger = async () => {
    if (!selectedClass) return;
    setIsExporting(true);
    const res = await fetchClassLeger(selectedClass.class_id, semester);
    if (res.data) {
      await exportLegerToExcel(res.data);
    } else {
      alert(res.error || "Gagal mengunduh leger nilai");
    }
    setIsExporting(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-violet-500" />
      </div>
    );
  }

  const completionPercent =
    overview && overview.totalStudents > 0
      ? Math.round((overview.totalFinalized / overview.totalStudents) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-md shadow-violet-200">
            <BookMarked size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800">
              Monitoring Raport Siswa
            </h1>
            <p className="text-xs font-semibold text-slate-500">
              {overview?.academicYear
                ? `Tahun Ajaran ${overview.academicYear.name} • Semester ${semester}`
                : "Tahun ajaran belum aktif"}
            </p>
          </div>
        </div>

        {/* Actions & Semester Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => router.push("/admin/raport/aspects")}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Sliders size={14} className="text-violet-600" />
            <span>Kelola Aspek & Indikator</span>
          </button>

          <div className="flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              onClick={() => setSemester("1")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                semester === "1"
                  ? "bg-violet-600 text-white shadow-sm shadow-violet-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Semester 1 (Ganjil)
            </button>
            <button
              onClick={() => setSemester("2")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                semester === "2"
                  ? "bg-violet-600 text-white shadow-sm shadow-violet-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Semester 2 (Genap)
            </button>
          </div>
        </div>
      </div>

      {/* Global Progress Statistics */}
      {overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-slate-500">
              <Users size={16} />
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Siswa</span>
            </div>
            <p className="mt-2 text-2xl font-black text-slate-800">
              {overview.totalStudents}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-600">
                <CheckCircle size={16} />
                <span className="text-[11px] font-bold uppercase tracking-wider">Selesai</span>
              </div>
              <span className="text-xs font-extrabold text-emerald-700">
                {completionPercent}%
              </span>
            </div>
            <p className="mt-2 text-2xl font-black text-emerald-700">
              {overview.totalFinalized}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-amber-600">
              <Clock size={16} />
              <span className="text-[11px] font-bold uppercase tracking-wider">Draft</span>
            </div>
            <p className="mt-2 text-2xl font-black text-amber-700">
              {overview.totalDraft}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-slate-500">
              <AlertCircle size={16} />
              <span className="text-[11px] font-bold uppercase tracking-wider">Belum Dibuat</span>
            </div>
            <p className="mt-2 text-2xl font-black text-slate-700">
              {overview.totalNotCreated}
            </p>
          </div>
        </div>
      )}

      {/* Main Content: Class List or Selected Class Students */}
      {!selectedClass ? (
        <div className="space-y-4">
          <h2 className="text-base font-extrabold text-slate-800">
            Progress per Kelas
          </h2>

          {overview?.classes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-400">
              Belum ada data kelas yang terdaftar.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview?.classes.map((cls) => {
                const percent =
                  cls.total_students > 0
                    ? Math.round((cls.finalized_count / cls.total_students) * 100)
                    : 0;

                return (
                  <div
                    key={cls.class_id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-violet-200 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                          <BookOpen size={12} />
                          {cls.class_name}
                        </span>
                        <span className="text-xs font-extrabold text-slate-700">
                          {percent}% Selesai
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-extrabold text-slate-800">
                        {cls.class_name}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500">
                        Guru Kelas: {cls.teacher_name}
                      </p>

                      {/* Progress bar */}
                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      {/* Breakdown badges */}
                      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-xl bg-emerald-50 p-2">
                          <p className="font-bold text-emerald-700">{cls.finalized_count}</p>
                          <p className="text-[10px] text-emerald-600">Selesai</p>
                        </div>
                        <div className="rounded-xl bg-amber-50 p-2">
                          <p className="font-bold text-amber-700">{cls.draft_count}</p>
                          <p className="text-[10px] text-amber-600">Draft</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2">
                          <p className="font-bold text-slate-600">{cls.not_created_count}</p>
                          <p className="text-[10px] text-slate-500">Belum</p>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectClass(cls)}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-violet-600 hover:text-white"
                    >
                      <span>Lihat Daftar Siswa</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Selected Class Detail View */
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedClass(null)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Raport Kelas {selectedClass.class_name}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Guru: {selectedClass.teacher_name} • Semester {semester}
                </p>
              </div>
            </div>

            <button
              onClick={handleExportLeger}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-100 disabled:opacity-50"
              title="Unduh Rekap Leger Nilai Raport Kelas ini ke file Excel (.xlsx)"
            >
              {isExporting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileSpreadsheet size={15} className="text-emerald-700" />
              )}
              <span>Unduh Leger Nilai (Excel)</span>
            </button>
          </div>

          {isLoadingStudents ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={36} className="animate-spin text-violet-500" />
            </div>
          ) : (
            <div className="space-y-2">
              {classStudents.map((item) => {
                const isFinalized = item.status === "FINALIZED";
                const isDraft = item.status === "DRAFT";
                const isNotCreated = !item.id;

                return (
                  <div
                    key={item.student_id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:border-slate-200 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 text-sm font-bold text-white shadow-sm">
                        {item.student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-800">
                          {item.student.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {isNotCreated
                            ? "Belum ada raport dibuat"
                            : `Terisi ${item.scores_count} dari ${item.total_indicators} indikator`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Status Badge */}
                      {isFinalized && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                          <CheckCircle size={12} />
                          Selesai
                        </span>
                      )}
                      {isDraft && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                          <Clock size={12} />
                          Draft
                        </span>
                      )}
                      {isNotCreated && (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                          Belum Dibuat
                        </span>
                      )}

                      {/* Action buttons */}
                      {item.id && (
                        <button
                          onClick={() => router.push(`/admin/raport/${item.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Eye size={14} />
                          Lihat Raport
                        </button>
                      )}

                      {isFinalized && (
                        <button
                          onClick={() => handleUnfinalize(item.id, item.student.name)}
                          disabled={unfinalizingId === item.id}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                          title="Buka kembali kunci raport agar dapat diedit oleh guru kelas"
                        >
                          {unfinalizingId === item.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Unlock size={14} />
                          )}
                          Buka Kunci
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
