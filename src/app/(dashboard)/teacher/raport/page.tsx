"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  Plus,
  Search,
  Baby,
  CheckCircle,
  AlertCircle,
  Loader2,
  ChevronRight,
  FileSpreadsheet,
} from "lucide-react";
import {
  fetchRaportsByClass,
  fetchTeacherClassInfo,
  actionCreateBulkRaports,
  actionCreateOrGetRaport,
  fetchTeacherClassLeger,
} from "@/app/actions/raport";
import type { RaportListItem, SemesterType } from "@/services/raport";
import { exportLegerToExcel } from "@/utils/exportLegerExcel";

export default function TeacherRaportPage() {
  const router = useRouter();
  const [semester, setSemester] = useState<SemesterType>("1");
  const [raports, setRaports] = useState<RaportListItem[]>([]);
  const [classInfo, setClassInfo] = useState<{
    classId: string;
    className: string;
    teacherId: string;
    academicYearId: string;
    academicYearName: string;
    studentCount: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadClassInfo();
  }, []);

  useEffect(() => {
    if (classInfo) {
      loadRaports();
    }
  }, [semester, classInfo]);

  const loadClassInfo = async () => {
    const res = await fetchTeacherClassInfo();
    if (res.data) setClassInfo(res.data);
    setIsLoading(false);
  };

  const loadRaports = async () => {
    setIsLoading(true);
    const res = await fetchRaportsByClass(semester);
    if (res.data) setRaports(res.data);
    setIsLoading(false);
  };

  const handleCreateBulk = async () => {
    setIsCreating(true);
    const res = await actionCreateBulkRaports(semester);
    if (res.data) {
      await loadRaports();
    }
    setIsCreating(false);
  };

  const handleExportLeger = async () => {
    setIsExporting(true);
    const res = await fetchTeacherClassLeger(semester);
    if (res.data) {
      await exportLegerToExcel(res.data);
    } else {
      alert(res.error || "Gagal mengunduh leger nilai");
    }
    setIsExporting(false);
  };

  const handleOpenRaport = async (studentId: string, raportId: string) => {
    if (raportId) {
      router.push(`/teacher/raport/${raportId}`);
    } else {
      // Create raport first, then navigate
      const res = await actionCreateOrGetRaport(studentId, semester);
      if (res.data) {
        router.push(`/teacher/raport/${res.data.id}`);
      }
    }
  };

  // Filter logic
  const filteredRaports = raports.filter((r) => {
    const matchesSearch = r.student.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "DRAFT" && r.status === "DRAFT") ||
      (statusFilter === "FINALIZED" && r.status === "FINALIZED") ||
      (statusFilter === "NOT_CREATED" && !r.id);
    return matchesSearch && matchesStatus;
  });

  // Stats
  const totalStudents = raports.length;
  const filledCount = raports.filter((r) => r.id && r.status === "FINALIZED").length;
  const draftCount = raports.filter((r) => r.id && r.status === "DRAFT").length;
  const notCreatedCount = raports.filter((r) => !r.id).length;

  const getStatusBadge = (item: RaportListItem) => {
    if (!item.id) {
      return (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500">
          Belum Dibuat
        </span>
      );
    }
    if (item.status === "FINALIZED") {
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
          Selesai
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
        Draft
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm shadow-indigo-200">
          <BookMarked size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">
            Raport Siswa
          </h1>
          <p className="mt-0.5 text-sm font-medium text-slate-500">
            {classInfo
              ? `${classInfo.className} — Semester ${semester}, ${classInfo.academicYearName}`
              : "Memuat..."}
          </p>
        </div>
      </div>

      {/* Semester Selector + Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex rounded-2xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setSemester("1")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              semester === "1"
                ? "bg-indigo-500 text-white shadow-sm shadow-indigo-200"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Semester 1
          </button>
          <button
            onClick={() => setSemester("2")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              semester === "2"
                ? "bg-indigo-500 text-white shadow-sm shadow-indigo-200"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Semester 2
          </button>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          <option value="ALL">Semua Status</option>
          <option value="DRAFT">Draft</option>
          <option value="FINALIZED">Selesai</option>
          <option value="NOT_CREATED">Belum Dibuat</option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500">
            <Baby size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Total Siswa</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold text-slate-800">{totalStudents}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Selesai</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">{filledCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-amber-600">
            <AlertCircle size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Draft</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold text-amber-700">{draftCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500">
            <AlertCircle size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Belum</span>
          </div>
          <p className="mt-1 text-2xl font-extrabold text-slate-600">{notCreatedCount}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder="Cari nama siswa atau NIS..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Student List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800">
            Daftar Penilaian
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportLeger}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-100 disabled:opacity-50"
              title="Unduh Rekap Nilai Leger Raport Kelas dalam format Excel (.xlsx)"
            >
              {isExporting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <FileSpreadsheet size={16} className="text-emerald-700" />
              )}
              <span className="hidden sm:inline">Unduh Leger (Excel)</span>
            </button>
            <button
              onClick={handleCreateBulk}
              disabled={isCreating}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:shadow-lg hover:shadow-indigo-300 disabled:opacity-50"
            >
              {isCreating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}
              Buat Raport Kelas
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={32} className="animate-spin text-indigo-400" />
          </div>
        ) : filteredRaports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 py-16 text-center">
            <BookMarked size={48} className="text-slate-300" />
            <p className="mt-3 font-bold text-slate-500">
              Tidak ada data raport
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Klik &ldquo;Buat Raport Kelas&rdquo; untuk memulai
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredRaports.map((item) => {
              const progressPercent =
                item.total_indicators > 0
                  ? Math.round(
                      (item.scores_count / item.total_indicators) * 100
                    )
                  : 0;

              return (
                <button
                  key={item.student_id}
                  onClick={() => handleOpenRaport(item.student_id, item.id)}
                  className="group w-full rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 text-base font-bold text-white shadow-inner">
                      {item.student.name.charAt(0).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate font-extrabold text-slate-800">
                          {item.student.name}
                        </h3>
                        {getStatusBadge(item)}
                      </div>
                      {/* Progress bar */}
                      {item.id && (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-500">
                              Progress Penilaian
                            </span>
                            <span className="font-bold text-slate-600">
                              {item.scores_count}/{item.total_indicators}
                            </span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-purple-500 transition-all duration-500"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Chevron */}
                    <ChevronRight
                      size={18}
                      className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
