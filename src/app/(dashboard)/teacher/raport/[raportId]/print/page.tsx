"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, FileX } from "lucide-react";
import {
  fetchRaportDetail,
  fetchRaportAspects,
  fetchAttendanceSummary,
} from "@/app/actions/raport";
import type {
  RaportDetail,
  RaportAspect,
  AttendanceSummary,
} from "@/services/raport";
import RaportDocument from "@/components/raport/RaportDocument";

export default function TeacherRaportPrintPage({
  params,
}: {
  params: Promise<{ raportId: string }>;
}) {
  const { raportId } = use(params);
  const router = useRouter();

  const [raport, setRaport] = useState<RaportDetail | null>(null);
  const [aspects, setAspects] = useState<RaportAspect[]>([]);
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [raportId]);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    const [raportRes, aspectsRes] = await Promise.all([
      fetchRaportDetail(raportId),
      fetchRaportAspects(),
    ]);

    if (raportRes.error || !raportRes.data) {
      setErrorMessage(raportRes.error || "Raport tidak ditemukan.");
      setIsLoading(false);
      return;
    }

    const r = raportRes.data;
    setRaport(r);

    if (aspectsRes.data) {
      setAspects(aspectsRes.data);
    }

    if (r.academic_year) {
      const attendRes = await fetchAttendanceSummary(
        r.student_id,
        r.semester,
        r.academic_year.name
      );
      if (attendRes.data) setAttendance(attendRes.data);
    }

    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  if (errorMessage || !raport) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm">
        <FileX size={56} className="text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-700">
          {errorMessage || "Raport tidak ditemukan"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Gagal memuat dokumen raport. Pastikan Anda memiliki akses ke data raport ini.
        </p>
        <button
          onClick={() => router.push(`/teacher/raport/${raportId}`)}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <ArrowLeft size={16} />
          Kembali ke Pengisian Raport
        </button>
      </div>
    );
  }

  return (
    <RaportDocument
      raport={raport}
      aspects={aspects}
      attendance={attendance}
      onBack={() => router.push(`/teacher/raport/${raportId}`)}
      backLabel="Kembali ke Penilaian"
      themeColor="indigo"
    />
  );
}
