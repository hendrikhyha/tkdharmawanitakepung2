"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, FileX, Unlock, CheckCircle } from "lucide-react";
import {
  fetchRaportDetail,
  fetchRaportAspects,
  fetchAttendanceSummary,
  actionUnfinalizeRaport,
} from "@/app/actions/raport";
import type {
  RaportDetail,
  RaportAspect,
  AttendanceSummary,
} from "@/services/raport";
import RaportDocument from "@/components/raport/RaportDocument";

export default function AdminRaportDetailPage({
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
  const [isUnfinalizing, setIsUnfinalizing] = useState(false);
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

  const handleUnfinalize = async () => {
    if (!raport) return;
    const confirm = window.confirm(
      `Buka kunci raport ${raport.student.name}? Status raport akan kembali menjadi DRAFT dan guru kelas dapat mengubah penilaian lagi.`
    );
    if (!confirm) return;

    setIsUnfinalizing(true);
    const res = await actionUnfinalizeRaport(raportId);
    if (res.success) {
      await loadData();
    } else {
      alert(res.error || "Gagal membuka kunci raport");
    }
    setIsUnfinalizing(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-violet-500" />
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
        <button
          onClick={() => router.push("/admin/raport")}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700"
        >
          <ArrowLeft size={16} />
          Kembali ke Monitoring Raport
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Admin Control Bar (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Status Raport:
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              raport.status === "FINALIZED"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {raport.status === "FINALIZED" ? "Selesai (Terkunci)" : "Draft (Dalam Proses)"}
          </span>
        </div>

        {raport.status === "FINALIZED" && (
          <button
            onClick={handleUnfinalize}
            disabled={isUnfinalizing}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-100 disabled:opacity-50"
          >
            {isUnfinalizing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Unlock size={14} />
            )}
            Buka Kunci Raport (Kembalikan ke Draft)
          </button>
        )}
      </div>

      {/* Shared Official Raport Document */}
      <RaportDocument
        raport={raport}
        aspects={aspects}
        attendance={attendance}
        onBack={() => router.push("/admin/raport")}
        backLabel="Kembali ke Monitoring Raport"
        themeColor="indigo"
      />
    </div>
  );
}
