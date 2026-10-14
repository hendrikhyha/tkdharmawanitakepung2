"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Loader2,
  Trash2,
  Edit2,
  Check,
  X,
  Sliders,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import {
  fetchAdminAllAspects,
  actionCreateIndicator,
  actionUpdateIndicator,
  actionDeleteIndicator,
} from "@/app/actions/raport";
import type { RaportAspect, RaportIndicator } from "@/services/raport";

const ASPECT_COLORS: Record<string, { badge: string; border: string; bg: string }> = {
  NAM: { badge: "bg-blue-100 text-blue-800", border: "border-l-blue-500", bg: "bg-blue-50/50" },
  FM: { badge: "bg-emerald-100 text-emerald-800", border: "border-l-emerald-500", bg: "bg-emerald-50/50" },
  KOG: { badge: "bg-amber-100 text-amber-800", border: "border-l-amber-500", bg: "bg-amber-50/50" },
  BHS: { badge: "bg-purple-100 text-purple-800", border: "border-l-purple-500", bg: "bg-purple-50/50" },
  SE: { badge: "bg-pink-100 text-pink-800", border: "border-l-pink-500", bg: "bg-pink-50/50" },
  SN: { badge: "bg-yellow-100 text-yellow-800", border: "border-l-yellow-500", bg: "bg-yellow-50/50" },
};

export default function AdminRaportAspectsPage() {
  const router = useRouter();
  const [aspects, setAspects] = useState<RaportAspect[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New indicator input per aspect: aspectId -> string
  const [newIndicatorNames, setNewIndicatorNames] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});

  // Editing indicator: indicatorId -> newName
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>("");

  useEffect(() => {
    loadAspects();
  }, []);

  const loadAspects = async () => {
    setIsLoading(true);
    const res = await fetchAdminAllAspects();
    if (res.data) {
      setAspects(res.data);
    }
    setIsLoading(false);
  };

  const handleAddIndicator = async (aspectId: string) => {
    const name = (newIndicatorNames[aspectId] || "").trim();
    if (!name) return;

    setIsSubmitting((prev) => ({ ...prev, [aspectId]: true }));
    const res = await actionCreateIndicator(aspectId, name);
    if (res.success && res.data) {
      setAspects((prev) =>
        prev.map((a) =>
          a.id === aspectId
            ? { ...a, raport_indicators: [...a.raport_indicators, res.data!] }
            : a
        )
      );
      setNewIndicatorNames((prev) => ({ ...prev, [aspectId]: "" }));
    } else {
      alert(res.error || "Gagal menambah indikator");
    }
    setIsSubmitting((prev) => ({ ...prev, [aspectId]: false }));
  };

  const handleStartEdit = (ind: RaportIndicator) => {
    setEditingId(ind.id);
    setEditingName(ind.name);
  };

  const handleSaveEdit = async (ind: RaportIndicator, aspectId: string) => {
    if (!editingName.trim()) return;

    const res = await actionUpdateIndicator(ind.id, editingName.trim(), ind.is_active);
    if (res.success) {
      setAspects((prev) =>
        prev.map((a) =>
          a.id === aspectId
            ? {
                ...a,
                raport_indicators: a.raport_indicators.map((i) =>
                  i.id === ind.id ? { ...i, name: editingName.trim() } : i
                ),
              }
            : a
        )
      );
      setEditingId(null);
    } else {
      alert(res.error || "Gagal memperbarui indikator");
    }
  };

  const handleToggleActive = async (ind: RaportIndicator, aspectId: string) => {
    const newStatus = !ind.is_active;
    const res = await actionUpdateIndicator(ind.id, ind.name, newStatus);
    if (res.success) {
      setAspects((prev) =>
        prev.map((a) =>
          a.id === aspectId
            ? {
                ...a,
                raport_indicators: a.raport_indicators.map((i) =>
                  i.id === ind.id ? { ...i, is_active: newStatus } : i
                ),
              }
            : a
        )
      );
    } else {
      alert(res.error || "Gagal mengubah status indikator");
    }
  };

  const handleDelete = async (indicatorId: string, aspectId: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus indikator ini?")) return;

    const res = await actionDeleteIndicator(indicatorId);
    if (res.success) {
      setAspects((prev) =>
        prev.map((a) =>
          a.id === aspectId
            ? {
                ...a,
                raport_indicators: a.raport_indicators.filter((i) => i.id !== indicatorId),
              }
            : a
        )
      );
    } else {
      alert(res.error || "Gagal menghapus indikator");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={40} className="animate-spin text-violet-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Top Header */}
      <div className="flex items-start gap-3">
        <button
          onClick={() => router.push("/admin/raport")}
          className="mt-1 rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-800">
            Pengaturan Aspek & Indikator Raport
          </h1>
          <p className="text-xs font-semibold text-slate-500">
            Kelola butir capaian 6 Aspek Perkembangan PAUD yang digunakan dalam penilaian raport TK Dharma Wanita Kepung II.
          </p>
        </div>
      </div>

      {/* Aspects List */}
      <div className="space-y-6">
        {aspects.map((aspect) => {
          const colors = ASPECT_COLORS[aspect.code] || {
            badge: "bg-slate-100 text-slate-800",
            border: "border-l-slate-400",
            bg: "bg-slate-50/50",
          };

          return (
            <div
              key={aspect.id}
              className={`overflow-hidden rounded-3xl border border-slate-100 border-l-4 bg-white shadow-sm ${colors.border}`}
            >
              {/* Aspect Header */}
              <div className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-5 ${colors.bg}`}>
                <div className="flex items-center gap-3">
                  <span className={`rounded-xl px-3 py-1 text-xs font-black uppercase ${colors.badge}`}>
                    {aspect.code}
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-800">
                      {aspect.name}
                    </h2>
                    {aspect.description && (
                      <p className="text-xs text-slate-500">{aspect.description}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {aspect.raport_indicators.filter((i) => i.is_active).length} Indikator Aktif
                </span>
              </div>

              {/* Indicators List */}
              <div className="divide-y divide-slate-100 p-2 sm:p-4">
                {aspect.raport_indicators.length === 0 ? (
                  <p className="py-6 text-center text-xs font-medium text-slate-400">
                    Belum ada indikator pada aspek ini.
                  </p>
                ) : (
                  aspect.raport_indicators.map((ind, idx) => {
                    const isEditing = editingId === ind.id;

                    return (
                      <div
                        key={ind.id}
                        className="flex flex-col gap-2 rounded-xl p-3 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                            {idx + 1}
                          </span>

                          {isEditing ? (
                            <div className="flex items-center gap-2 flex-1">
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                className="w-full rounded-xl border border-violet-300 px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                                autoFocus
                              />
                              <button
                                onClick={() => handleSaveEdit(ind, aspect.id)}
                                className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                                title="Simpan perubahan"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="rounded-lg bg-slate-200 p-1.5 text-slate-600 hover:bg-slate-300"
                                title="Batal"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <p
                              className={`text-xs font-semibold truncate ${
                                ind.is_active ? "text-slate-800" : "text-slate-400 line-through"
                              }`}
                            >
                              {ind.name}
                            </p>
                          )}
                        </div>

                        {!isEditing && (
                          <div className="flex items-center gap-2 self-end sm:self-center">
                            {/* Toggle Active Button */}
                            <button
                              onClick={() => handleToggleActive(ind, aspect.id)}
                              className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                                ind.is_active
                                  ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                              }`}
                            >
                              {ind.is_active ? "Aktif" : "Nonaktif"}
                            </button>

                            {/* Edit Button */}
                            <button
                              onClick={() => handleStartEdit(ind)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                              title="Ubah teks indikator"
                            >
                              <Edit2 size={13} />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDelete(ind.id, aspect.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                              title="Hapus indikator"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {/* Add Indicator Input */}
                <div className="pt-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`Tambah indikator baru untuk ${aspect.name}...`}
                      value={newIndicatorNames[aspect.id] || ""}
                      onChange={(e) =>
                        setNewIndicatorNames((prev) => ({
                          ...prev,
                          [aspect.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddIndicator(aspect.id);
                      }}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <button
                      onClick={() => handleAddIndicator(aspect.id)}
                      disabled={isSubmitting[aspect.id] || !newIndicatorNames[aspect.id]?.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
                    >
                      {isSubmitting[aspect.id] ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Plus size={14} />
                      )}
                      <span>Tambah</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
