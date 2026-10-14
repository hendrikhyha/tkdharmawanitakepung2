"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Eye,
  Loader2,
  CheckCircle,
  Lock,
  Unlock,
  CalendarCheck,
  Mic,
  Printer,
  Camera,
  Upload,
  Trash2,
} from "lucide-react";
import {
  fetchRaportDetail,
  fetchRaportAspects,
  actionSaveScores,
  actionSaveNotes,
  actionFinalizeRaport,
  fetchAttendanceSummary,
  actionUploadRaportPhoto,
  actionDeleteRaportPhoto,
} from "@/app/actions/raport";
import type {
  RaportDetail,
  RaportAspect,
  RaportGrade,
  AttendanceSummary,
  RaportPhotoItem,
} from "@/services/raport";
import VoiceTypingButton from "@/components/shared/VoiceTypingButton";
import { use } from "react";

const GRADE_OPTIONS: { value: RaportGrade; label: string; color: string }[] = [
  { value: "BB", label: "BB", color: "bg-red-100 text-red-600 border-red-300 ring-red-200" },
  { value: "MB", label: "MB", color: "bg-amber-100 text-amber-600 border-amber-300 ring-amber-200" },
  { value: "BSH", label: "BSH", color: "bg-sky-100 text-sky-600 border-sky-300 ring-sky-200" },
  { value: "BSB", label: "BSB", color: "bg-emerald-100 text-emerald-600 border-emerald-300 ring-emerald-200" },
];

const ASPECT_COLORS: Record<string, string> = {
  NAM: "border-l-blue-400",
  FM: "border-l-green-400",
  KOG: "border-l-orange-400",
  BHS: "border-l-purple-400",
  SE: "border-l-pink-400",
  SN: "border-l-yellow-400",
};

export default function TeacherRaportDetailPage({
  params,
}: {
  params: Promise<{ raportId: string }>;
}) {
  const { raportId } = use(params);
  const router = useRouter();

  const [raport, setRaport] = useState<RaportDetail | null>(null);
  const [aspects, setAspects] = useState<RaportAspect[]>([]);
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [activeTab, setActiveTab] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);

  // Local state for scores (indicator_id -> { grade, narrative })
  const [scores, setScores] = useState<
    Record<string, { grade: RaportGrade | null; narrative: string }>
  >({});
  const [generalNotes, setGeneralNotes] = useState("");
  const [teacherNotes, setTeacherNotes] = useState("");
  const [photos, setPhotos] = useState<RaportPhotoItem[]>([]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoCaption, setPhotoCaption] = useState("");

  useEffect(() => {
    loadData();
  }, [raportId]);

  const loadData = async () => {
    setIsLoading(true);
    const [raportRes, aspectsRes] = await Promise.all([
      fetchRaportDetail(raportId),
      fetchRaportAspects(),
    ]);

    if (raportRes.data) {
      const r = raportRes.data;
      setRaport(r);
      setGeneralNotes(r.general_notes || "");
      setTeacherNotes(r.teacher_notes || "");
      setPhotos(r.photos || []);

      // Load existing scores into local state
      const scoresMap: Record<string, { grade: RaportGrade | null; narrative: string }> = {};
      for (const score of r.scores) {
        scoresMap[score.indicator_id] = {
          grade: score.grade,
          narrative: score.narrative || "",
        };
      }
      setScores(scoresMap);

      // Load attendance
      if (r.academic_year) {
        const attendRes = await fetchAttendanceSummary(
          r.student_id,
          r.semester,
          r.academic_year.name
        );
        if (attendRes.data) setAttendance(attendRes.data);
      }
    }

    if (aspectsRes.data) {
      setAspects(aspectsRes.data);
      if (aspectsRes.data.length > 0) {
        setActiveTab(aspectsRes.data[0].code);
      }
    }

    setIsLoading(false);
  };

  const updateScore = useCallback(
    (indicatorId: string, field: "grade" | "narrative", value: any) => {
      setScores((prev) => ({
        ...prev,
        [indicatorId]: {
          grade: prev[indicatorId]?.grade || null,
          narrative: prev[indicatorId]?.narrative || "",
          [field]: value,
        },
      }));
      setAutoSaved(false);
    },
    []
  );

  const handleVoiceTranscript = useCallback(
    (indicatorId: string, text: string) => {
      setScores((prev) => {
        const existing = prev[indicatorId]?.narrative || "";
        return {
          ...prev,
          [indicatorId]: {
            grade: prev[indicatorId]?.grade || null,
            narrative: existing ? `${existing} ${text}` : text,
          },
        };
      });
      setAutoSaved(false);
    },
    []
  );

  const handleVoiceGeneralNotes = useCallback((text: string) => {
    setGeneralNotes((prev) => (prev ? `${prev} ${text}` : text));
    setAutoSaved(false);
  }, []);

  const handleVoiceTeacherNotes = useCallback((text: string) => {
    setTeacherNotes((prev) => (prev ? `${prev} ${text}` : text));
    setAutoSaved(false);
  }, []);

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !raport) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran foto maksimal 5 MB");
      return;
    }

    setIsUploadingPhoto(true);
    const formData = new FormData();
    formData.append("raportId", raportId);
    formData.append("file", file);
    formData.append("caption", photoCaption);

    const res = await actionUploadRaportPhoto(formData);
    if (res.success && res.data) {
      setPhotos((prev) => [...prev, res.data!]);
      setPhotoCaption("");
      e.target.value = "";
    } else {
      alert(res.error || "Gagal mengunggah foto");
    }
    setIsUploadingPhoto(false);
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!window.confirm("Hapus foto dokumentasi ini?")) return;
    const res = await actionDeleteRaportPhoto(photoId);
    if (res.success) {
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    } else {
      alert(res.error || "Gagal menghapus foto");
    }
  };

  const handleSave = async () => {
    if (!raport || raport.status === "FINALIZED") return;
    setIsSaving(true);

    // Save scores
    const scoresArray = Object.entries(scores).map(([indicator_id, data]) => ({
      indicator_id,
      grade: data.grade,
      narrative: data.narrative || null,
    }));

    const [scoresRes, notesRes] = await Promise.all([
      actionSaveScores(raportId, scoresArray),
      actionSaveNotes(raportId, generalNotes || null, teacherNotes || null),
    ]);

    if (scoresRes.success && notesRes.success) {
      setAutoSaved(true);
      setTimeout(() => setAutoSaved(false), 3000);
    }

    setIsSaving(false);
  };

  const handleFinalize = async () => {
    if (!raport) return;
    const confirm = window.confirm(
      "Apakah Anda yakin ingin menfinalisasi raport ini? Raport yang sudah difinalisasi tidak bisa diedit lagi."
    );
    if (!confirm) return;

    setIsFinalizing(true);
    await handleSave();
    const res = await actionFinalizeRaport(raportId);
    if (res.success) {
      await loadData();
    }
    setIsFinalizing(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!raport) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-bold text-slate-500">Raport tidak ditemukan</p>
      </div>
    );
  }

  const isFinalized = raport.status === "FINALIZED";
  const activeAspect = aspects.find((a) => a.code === activeTab);

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Header */}
      <div className="flex items-start gap-3">
        <button
          onClick={() => router.push("/teacher/raport")}
          className="mt-1 rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-1 items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 text-xl font-bold text-white shadow-inner">
            {raport.student.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-800">
              {raport.student.name}
            </h1>
            <p className="text-sm font-medium text-slate-500">
              {raport.class.name} • Semester {raport.semester}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/teacher/raport/${raportId}/print`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
            title="Pratinjau & Cetak Dokumen Raport"
          >
            <Printer size={15} />
            <span className="hidden sm:inline">Cetak Dokumen</span>
          </button>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
              isFinalized
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {isFinalized ? "Selesai" : "Draft"}
          </span>
        </div>
      </div>

      {/* Aspect Tabs */}
      <div className="no-scrollbar -mx-2 flex gap-1 overflow-x-auto px-2">
        {aspects.map((aspect) => (
          <button
            key={aspect.code}
            onClick={() => setActiveTab(aspect.code)}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              activeTab === aspect.code
                ? "bg-indigo-500 text-white shadow-sm shadow-indigo-200"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
            }`}
          >
            {aspect.code}
          </button>
        ))}
        <button
          onClick={() => setActiveTab("CATATAN")}
          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
            activeTab === "CATATAN"
              ? "bg-indigo-500 text-white shadow-sm shadow-indigo-200"
              : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
          }`}
        >
          Catatan
        </button>
        <button
          onClick={() => setActiveTab("FOTO")}
          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
            activeTab === "FOTO"
              ? "bg-indigo-500 text-white shadow-sm shadow-indigo-200"
              : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
          }`}
        >
          Foto ({photos.length})
        </button>
      </div>

      {/* Tab Content: Aspect Indicators */}
      {activeAspect && (
        <div className="space-y-4">
          {/* Aspect Header */}
          <div
            className={`rounded-2xl border-l-4 bg-white p-4 shadow-sm ${
              ASPECT_COLORS[activeAspect.code] || "border-l-slate-400"
            }`}
          >
            <h2 className="text-lg font-extrabold text-slate-800">
              {activeAspect.name}
            </h2>
            {activeAspect.description && (
              <p className="mt-0.5 text-sm text-slate-500">
                {activeAspect.description}
              </p>
            )}
          </div>

          {/* Indicators */}
          {activeAspect.raport_indicators.map((indicator) => {
            const scoreData = scores[indicator.id] || {
              grade: null,
              narrative: "",
            };

            return (
              <div
                key={indicator.id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
              >
                <p className="font-bold text-slate-800">{indicator.name}</p>

                {/* Grade Selector */}
                <div className="mt-3 flex gap-2">
                  {GRADE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() =>
                        !isFinalized &&
                        updateScore(indicator.id, "grade", option.value)
                      }
                      disabled={isFinalized}
                      className={`flex-1 rounded-xl border-2 px-3 py-2 text-sm font-bold transition-all ${
                        scoreData.grade === option.value
                          ? `${option.color} ring-2 scale-105`
                          : "border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300"
                      } ${isFinalized ? "cursor-default" : "cursor-pointer"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {/* Narrative with Voice Typing */}
                <div className="mt-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500">
                      Catatan Guru / Narasi Raport
                    </label>
                    {!isFinalized && (
                      <VoiceTypingButton
                        onTranscript={(text) =>
                          handleVoiceTranscript(indicator.id, text)
                        }
                        className="mb-1"
                      />
                    )}
                  </div>
                  <textarea
                    value={scoreData.narrative}
                    onChange={(e) =>
                      !isFinalized &&
                      updateScore(indicator.id, "narrative", e.target.value)
                    }
                    disabled={isFinalized}
                    placeholder="Tulis catatan perkembangan..."
                    rows={2}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab Content: Catatan (Notes + Attendance) */}
      {activeTab === "CATATAN" && (
        <div className="space-y-4">
          {/* Attendance Summary */}
          {attendance && (
            <div className="rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 to-indigo-50 p-5">
              <div className="flex items-center gap-2">
                <CalendarCheck size={20} className="text-sky-600" />
                <h3 className="text-base font-extrabold text-slate-800">
                  Ringkasan Kehadiran Semester {raport.semester}
                </h3>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-white/70 p-3 text-center">
                  <p className="text-2xl font-extrabold text-emerald-600">
                    {attendance.present}
                  </p>
                  <p className="text-xs font-bold text-slate-500">Hadir</p>
                </div>
                <div className="rounded-xl bg-white/70 p-3 text-center">
                  <p className="text-2xl font-extrabold text-amber-600">
                    {attendance.sick}
                  </p>
                  <p className="text-xs font-bold text-slate-500">Sakit</p>
                </div>
                <div className="rounded-xl bg-white/70 p-3 text-center">
                  <p className="text-2xl font-extrabold text-sky-600">
                    {attendance.excused}
                  </p>
                  <p className="text-xs font-bold text-slate-500">Izin</p>
                </div>
                <div className="rounded-xl bg-white/70 p-3 text-center">
                  <p className="text-2xl font-extrabold text-red-600">
                    {attendance.absent}
                  </p>
                  <p className="text-xs font-bold text-slate-500">Alpha</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white/80 p-3">
                <span className="text-sm font-bold text-slate-600">
                  Tingkat Kehadiran
                </span>
                <span className="text-xl font-extrabold text-indigo-600">
                  {attendance.rate}%
                </span>
              </div>
            </div>
          )}

          {/* General Notes */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-800">
                Catatan Umum
              </h3>
              {!isFinalized && (
                <VoiceTypingButton onTranscript={handleVoiceGeneralNotes} />
              )}
            </div>
            <textarea
              value={generalNotes}
              onChange={(e) => !isFinalized && setGeneralNotes(e.target.value)}
              disabled={isFinalized}
              placeholder="Catatan umum tentang perkembangan siswa..."
              rows={4}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-50"
            />
          </div>

          {/* Teacher Notes */}
          <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-yellow-50 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-800">
                Pesan / Kesan Guru
              </h3>
              {!isFinalized && (
                <VoiceTypingButton onTranscript={handleVoiceTeacherNotes} />
              )}
            </div>
            <textarea
              value={teacherNotes}
              onChange={(e) => !isFinalized && setTeacherNotes(e.target.value)}
              disabled={isFinalized}
              placeholder="Pesan, kesan, dan saran untuk orang tua..."
              rows={4}
              className="mt-2 w-full rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-amber-50/30"
            />
          </div>
        </div>
      )}

      {/* Tab Content: Foto Dokumentasi */}
      {activeTab === "FOTO" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-800">
              Dokumentasi Kegiatan & Karya Anak
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Unggah foto karya atau kegiatan anak selama semester ini. Foto ini akan otomatis terlampir pada dokumen cetak raport resmi anak.
            </p>

            {!isFinalized && (
              <div className="mt-4 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder="Keterangan foto (misal: Ananda membuat kreasi kolase bunga)..."
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700">
                    {isUploadingPhoto ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Upload size={16} />
                    )}
                    <span>{isUploadingPhoto ? "Mengunggah..." : "Pilih & Unggah Foto"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPhoto}
                      disabled={isUploadingPhoto}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 py-16 text-center">
              <Camera size={40} className="text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-500">
                Belum ada foto dokumentasi yang diunggah
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Gunakan tombol di atas untuk mengunggah foto portofolio anak.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.image_url}
                      alt={photo.caption || "Dokumentasi raport"}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-slate-700">
                      {photo.caption || "Tanpa keterangan"}
                    </p>
                  </div>
                  {!isFinalized && (
                    <button
                      onClick={() => handleDeletePhoto(photo.id)}
                      className="absolute right-2 top-2 rounded-xl bg-black/60 p-2 text-white backdrop-blur-sm transition hover:bg-red-600"
                      title="Hapus foto"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="sticky bottom-0 -mx-4 border-t border-slate-100 bg-white/95 px-4 py-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {autoSaved && (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 animate-in fade-in duration-300">
                <CheckCircle size={14} />
                Tersimpan
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {!isFinalized ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition-all hover:bg-slate-50 disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  Simpan Draft
                </button>
                <button
                  onClick={handleFinalize}
                  disabled={isFinalizing || isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:shadow-lg disabled:opacity-50"
                >
                  {isFinalizing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Lock size={16} />
                  )}
                  Finalisasi
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push(`/teacher/raport/${raportId}/print`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:shadow-lg"
                >
                  <Printer size={16} />
                  Cetak Raport
                </button>
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
                  <CheckCircle size={16} />
                  Raport Selesai
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
