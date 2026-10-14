"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Download,
  Eye,
  Loader2,
  FileX,
  Calendar,
} from "lucide-react";
import { fetchParentRaports } from "@/app/actions/raport";

interface ParentRaportItem {
  id: string;
  semester: string;
  status: string;
  finalized_at: string | null;
  student_name: string;
  student_id: string;
  class_name: string;
  teacher_name: string;
  academic_year: string;
}

export default function ParentRaportPage() {
  const router = useRouter();
  const [raports, setRaports] = useState<ParentRaportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRaports();
  }, []);

  const loadRaports = async () => {
    setIsLoading(true);
    const res = await fetchParentRaports();
    if (res.data) setRaports(res.data as ParentRaportItem[]);
    setIsLoading(false);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-pink-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-rose-500 text-white shadow-sm shadow-pink-200">
          <Award size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">
            Raport Anak
          </h1>
          <p className="mt-0.5 text-sm font-medium text-slate-500">
            Raport perkembangan anak Anda
          </p>
        </div>
      </div>

      {/* Raport Cards */}
      {raports.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 py-20 text-center">
          <FileX size={56} className="text-slate-300" />
          <p className="mt-4 text-lg font-bold text-slate-500">
            Belum ada raport yang tersedia
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Raport akan muncul setelah guru menyelesaikan penilaian.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {raports.map((raport) => (
            <div
              key={raport.id}
              className="group rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:border-pink-200 hover:shadow-md"
            >
              {/* Semester Badge */}
              <div className="mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    raport.semester === "1"
                      ? "bg-sky-100 text-sky-700"
                      : "bg-violet-100 text-violet-700"
                  }`}
                >
                  <Calendar size={12} />
                  Semester {raport.semester}
                </span>
              </div>

              {/* Info */}
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-slate-800">
                  {raport.student_name}
                </h3>
                <p className="text-sm font-medium text-slate-500">
                  Tahun Ajaran {raport.academic_year}
                </p>
                <p className="text-sm text-slate-500">
                  {raport.class_name} • Guru: {raport.teacher_name}
                </p>
                <p className="text-xs text-slate-400">
                  Diselesaikan: {formatDate(raport.finalized_at)}
                </p>
              </div>

              {/* Actions */}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => router.push(`/parent/raport/${raport.id}`)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-pink-200 transition-all hover:shadow-md hover:shadow-pink-300"
                >
                  <Eye size={16} />
                  Lihat Raport
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
