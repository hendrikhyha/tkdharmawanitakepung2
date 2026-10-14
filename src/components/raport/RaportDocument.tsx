"use client";

import { Printer, ArrowLeft, CalendarCheck, Camera } from "lucide-react";
import type {
  RaportDetail,
  RaportAspect,
  RaportGrade,
  AttendanceSummary,
} from "@/services/raport";

const GRADE_INFO: Record<
  RaportGrade,
  { label: string; fullLabel: string; badgeClass: string }
> = {
  BB: {
    label: "BB",
    fullLabel: "Belum Berkembang",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  MB: {
    label: "MB",
    fullLabel: "Mulai Berkembang",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  BSH: {
    label: "BSH",
    fullLabel: "Berkembang Sesuai Harapan",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  BSB: {
    label: "BSB",
    fullLabel: "Berkembang Sangat Baik",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const ASPECT_ACCENTS: Record<string, { bg: string; border: string; text: string }> = {
  NAM: { bg: "bg-blue-50/70", border: "border-blue-400", text: "text-blue-900" },
  FM: { bg: "bg-emerald-50/70", border: "border-emerald-400", text: "text-emerald-900" },
  KOG: { bg: "bg-amber-50/70", border: "border-amber-400", text: "text-amber-900" },
  BHS: { bg: "bg-purple-50/70", border: "border-purple-400", text: "text-purple-900" },
  SE: { bg: "bg-pink-50/70", border: "border-pink-400", text: "text-pink-900" },
  SN: { bg: "bg-yellow-50/70", border: "border-yellow-400", text: "text-yellow-900" },
};

interface RaportDocumentProps {
  raport: RaportDetail;
  aspects: RaportAspect[];
  attendance: AttendanceSummary | null;
  onBack?: () => void;
  backLabel?: string;
  themeColor?: "pink" | "indigo";
}

export default function RaportDocument({
  raport,
  aspects,
  attendance,
  onBack,
  backLabel = "Kembali",
  themeColor = "pink",
}: RaportDocumentProps) {
  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const scoreMap = new Map(raport.scores.map((s) => [s.indicator_id, s]));

  const buttonGradient =
    themeColor === "indigo"
      ? "from-indigo-600 to-purple-600 shadow-indigo-200 hover:shadow-indigo-300"
      : "from-pink-500 to-rose-500 shadow-pink-200 hover:shadow-pink-300";

  return (
    <div className="space-y-6 pb-12 animate-in fade-in zoom-in-95 duration-500 print:m-0 print:p-0 print:space-y-4">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        {onBack && (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft size={18} />
            {backLabel}
          </button>
        )}

        <button
          onClick={handlePrint}
          className={`inline-flex items-center gap-2 rounded-xl bg-gradient-to-r ${buttonGradient} px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:shadow-lg ml-auto`}
        >
          <Printer size={18} />
          Cetak / Unduh PDF
        </button>
      </div>

      {/* Official Kindergarten Header (Kop Surat) */}
      <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm print:border-none print:p-0 print:shadow-none">
        <div className="border-b-2 border-slate-800 pb-5 text-center print:border-b-2 print:pb-4">
          <div className="flex items-center justify-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-dharma-wanita.png"
              alt="Logo TK Dharma Wanita"
              className="h-16 w-16 object-contain print:h-14 print:w-14"
            />
            <div className="text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 print:text-black">
                Yayasan Dharma Wanita Persatuan
              </p>
              <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 sm:text-2xl print:text-black">
                TK DHARMA WANITA KEPUNG II
              </h1>
              <p className="text-xs text-slate-600 print:text-black">
                Kecamatan Kepung, Kabupaten Kediri, Jawa Timur
              </p>
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-block rounded-full bg-slate-100 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-800 print:border print:border-black print:bg-transparent print:text-black">
              Laporan Capaian Perkembangan Anak Didik
            </span>
          </div>
        </div>

        {/* Student & Class Identity */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm text-slate-700 print:grid-cols-2 print:gap-2 print:text-xs">
          <div className="space-y-1.5">
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Nama Siswa</span>
              <span className="font-bold text-slate-900 print:text-black">: {raport.student?.name}</span>
            </div>
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Kelompok / Kelas</span>
              <span className="font-bold text-slate-900 print:text-black">: {raport.class?.name}</span>
            </div>
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Guru Kelas</span>
              <span className="text-slate-800 print:text-black">: {raport.teacher?.users?.name || "-"}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Tahun Ajaran</span>
              <span className="font-bold text-slate-900 print:text-black">: {raport.academic_year?.name}</span>
            </div>
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Semester</span>
              <span className="font-bold text-slate-900 print:text-black">
                : {raport.semester} ({raport.semester === "1" ? "Ganjil" : "Genap"})
              </span>
            </div>
            <div className="flex">
              <span className="w-36 font-semibold text-slate-500 print:text-black">Tanggal Raport</span>
              <span className="text-slate-800 print:text-black">
                : {formatDate(raport.finalized_at || raport.created_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Predicate Legend */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm print:border print:border-slate-300 print:p-3 print:shadow-none break-inside-avoid">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 print:text-black">
          Keterangan Skala Penilaian Capaian:
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
          {(Object.keys(GRADE_INFO) as RaportGrade[]).map((key) => {
            const item = GRADE_INFO[key];
            return (
              <div
                key={key}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${item.badgeClass} print:border print:bg-transparent print:text-black`}
              >
                <span className="font-extrabold">{item.label}</span>
                <span className="text-[11px] font-medium text-slate-600 print:text-black">
                  = {item.fullLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6 Aspek Perkembangan */}
      <div className="space-y-6 print:space-y-4">
        {aspects.map((aspect, aspectIndex) => {
          const accent = ASPECT_ACCENTS[aspect.code] || {
            bg: "bg-slate-50",
            border: "border-slate-400",
            text: "text-slate-800",
          };

          return (
            <div
              key={aspect.id}
              className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm print:rounded-xl print:border print:border-slate-300 print:shadow-none break-inside-avoid"
            >
              {/* Aspect Header */}
              <div
                className={`flex items-center justify-between border-b px-6 py-4 ${accent.bg} ${accent.border} print:bg-slate-100 print:px-4 print:py-2`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white font-extrabold text-slate-800 shadow-sm print:border print:border-slate-400">
                    {aspectIndex + 1}
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-800 print:text-sm">
                      {aspect.name}
                    </h2>
                    {aspect.description && (
                      <p className="text-xs text-slate-500 print:hidden">
                        {aspect.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-sm print:hidden">
                  {aspect.code}
                </span>
              </div>

              {/* Indicators */}
              <div className="divide-y divide-slate-100 print:divide-slate-200">
                {aspect.raport_indicators.map((indicator, indIndex) => {
                  const score = scoreMap.get(indicator.id);
                  const grade = score?.grade;
                  const gradeItem = grade ? GRADE_INFO[grade] : null;

                  return (
                    <div
                      key={indicator.id}
                      className="p-5 sm:p-6 print:p-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-800 print:text-xs">
                            {indIndex + 1}. {indicator.name}
                          </p>
                          {score?.narrative ? (
                            <p className="mt-2 text-sm leading-relaxed text-slate-600 print:mt-1 print:text-xs print:leading-normal">
                              {score.narrative}
                            </p>
                          ) : (
                            <p className="mt-1 text-xs italic text-slate-400 print:hidden">
                              (Tidak ada catatan narasi khusus)
                            </p>
                          )}
                        </div>

                        {/* Grade Badge */}
                        <div className="shrink-0">
                          {gradeItem ? (
                            <div
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${gradeItem.badgeClass} print:border-black print:bg-transparent print:text-black`}
                            >
                              <span>{gradeItem.label}</span>
                              <span className="hidden sm:inline font-medium text-slate-500 print:hidden">
                                • {gradeItem.fullLabel}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              Belum dinilai
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Attendance Summary */}
      {attendance && (
        <div className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm print:rounded-xl print:border print:border-slate-300 print:p-4 print:shadow-none break-inside-avoid">
          <div className="flex items-center gap-2">
            <CalendarCheck size={20} className="text-sky-600 print:hidden" />
            <h3 className="text-base font-extrabold text-slate-800 print:text-sm">
              Rekapitulasi Kehadiran (Semester {raport.semester})
            </h3>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 text-center print:grid-cols-5 print:gap-2">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3 print:border-slate-300 print:bg-transparent">
              <p className="text-2xl font-black text-emerald-600 print:text-sm print:text-black">
                {attendance.present}
              </p>
              <p className="text-xs font-bold text-slate-600 print:text-[10px]">Hadir (Hari)</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3 print:border-slate-300 print:bg-transparent">
              <p className="text-2xl font-black text-amber-600 print:text-sm print:text-black">
                {attendance.sick}
              </p>
              <p className="text-xs font-bold text-slate-600 print:text-[10px]">Sakit</p>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3 print:border-slate-300 print:bg-transparent">
              <p className="text-2xl font-black text-sky-600 print:text-sm print:text-black">
                {attendance.excused}
              </p>
              <p className="text-xs font-bold text-slate-600 print:text-[10px]">Izin</p>
            </div>
            <div className="rounded-2xl border border-red-100 bg-red-50/50 p-3 print:border-slate-300 print:bg-transparent">
              <p className="text-2xl font-black text-red-600 print:text-sm print:text-black">
                {attendance.absent}
              </p>
              <p className="text-xs font-bold text-slate-600 print:text-[10px]">Tanpa Keterangan</p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3 print:border-slate-300 print:bg-transparent">
              <p className="text-2xl font-black text-indigo-600 print:text-sm print:text-black">
                {attendance.rate}%
              </p>
              <p className="text-xs font-bold text-slate-600 print:text-[10px]">Tingkat Kehadiran</p>
            </div>
          </div>
        </div>
      )}

      {/* Portfolio / Documentation Photos */}
      {raport.photos && raport.photos.length > 0 && (
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm print:rounded-xl print:border print:border-slate-300 print:p-4 print:shadow-none break-inside-avoid">
          <div className="flex items-center gap-2">
            <Camera size={20} className="text-pink-600 print:hidden" />
            <h3 className="text-base font-extrabold text-slate-800 print:text-sm">
              Dokumentasi Kegiatan & Karya Anak
            </h3>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-2 print:gap-3">
            {raport.photos.map((photo, pIdx) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50 print:border-slate-300"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.image_url}
                    alt={photo.caption || `Foto ${pIdx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                {photo.caption && (
                  <div className="p-2.5 text-center">
                    <p className="text-xs font-semibold text-slate-700 print:text-[10px] print:text-black">
                      {photo.caption}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* General Notes and Teacher Advice */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2 print:gap-4 break-inside-avoid">
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm print:rounded-xl print:border print:border-slate-300 print:p-4 print:shadow-none">
          <h3 className="text-base font-extrabold text-slate-800 print:text-sm">
            Catatan Pertumbuhan & Perkembangan
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-line print:text-xs print:leading-normal">
            {raport.general_notes || "Ananda menunjukkan perkembangan yang baik secara keseluruhan sepanjang semester ini."}
          </p>
        </div>

        <div className="rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50/50 to-orange-50/30 p-6 shadow-sm print:rounded-xl print:border print:border-slate-300 print:bg-transparent print:p-4 print:shadow-none">
          <h3 className="text-base font-extrabold text-amber-900 print:text-sm print:text-black">
            Pesan & Motivasi untuk Orang Tua
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-line print:text-xs print:leading-normal">
            {raport.teacher_notes || "Mohon terus didampingi dan dimotivasi kegiatan belajarnya di rumah."}
          </p>
        </div>
      </div>

      {/* Signatures Section */}
      <div className="mt-8 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm print:mt-6 print:border-none print:p-0 print:shadow-none break-inside-avoid">
        <p className="text-right text-xs text-slate-500 print:text-black">
          Kepung, {formatDate(raport.finalized_at || raport.created_at)}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-4 text-center text-xs text-slate-800 print:grid-cols-3 print:gap-2 print:text-[11px] print:text-black">
          <div>
            <p className="font-semibold">Mengetahui,</p>
            <p className="font-semibold">Orang Tua / Wali Siswa</p>
            <div className="my-16 print:my-14" />
            <p className="font-bold underline">( ............................................ )</p>
          </div>

          <div>
            <p className="font-semibold">Mengetahui,</p>
            <p className="font-semibold">Kepala TK Dharma Wanita Kepung II</p>
            <div className="my-16 print:my-14" />
            <p className="font-bold underline">( SUPARMI, S.Pd )</p>
          </div>

          <div>
            <p className="font-semibold">Guru Kelas,</p>
            <p className="font-semibold">{raport.class?.name}</p>
            <div className="my-16 print:my-14" />
            <p className="font-bold underline">
              ( {raport.teacher?.users?.name || "Guru Kelas"} )
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
