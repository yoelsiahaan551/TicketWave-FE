"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ScanLine,
  MapPin,
  Plus,
  Users,
  UserPlus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Mail,
  Phone,
  Eye,
  EyeOff,
} from "lucide-react";
import api from "@/app/lib/api";
import { useAuth } from "@/app/context/AuthContext";

const STATUS_BADGES = {
  draft: "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  published: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300",
  on_sale: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
  sales_closed: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
  ongoing: "border-blue-200 bg-blue-50 text-[#0080f2] dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300",
  finished: "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400",
  archived: "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400",
};

export default function OfficerEventsPage() {
  const { user } = useAuth();
  const hasAgency = Boolean(user?.agency_id);
  const isManager = Boolean(user?.is_manager);

  const [events, setEvents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(hasAgency);
  const [error, setError] = useState(null);

  // Create Event state (Manager only)
  const [showEventForm, setShowEventForm] = useState(false);
  const [evName, setEvName] = useState("");
  const [evArtist, setEvArtist] = useState("");
  const [evVenue, setEvVenue] = useState("");
  const [evCity, setEvCity] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evTime, setEvTime] = useState("19:00");
  const [evDesc, setEvDesc] = useState("");
  const [ttName, setTtName] = useState("Regular");
  const [ttPrice, setTtPrice] = useState("150000");
  const [ttQuota, setTtQuota] = useState("100");
  const [evSubmitting, setEvSubmitting] = useState(false);
  const [evFeedback, setEvFeedback] = useState(null);

  // Register Kasir/Staff state (Manager only)
  const [kasirName, setKasirName] = useState("");
  const [kasirEmail, setKasirEmail] = useState("");
  const [kasirPhone, setKasirPhone] = useState("");
  const [kasirPassword, setKasirPassword] = useState("");
  const [showKasirPwd, setShowKasirPwd] = useState(false);
  const [kasirSubmitting, setKasirSubmitting] = useState(false);
  const [kasirFeedback, setKasirFeedback] = useState(null);

  const loadAgencyData = useCallback(async () => {
    if (!hasAgency) return;
    setLoading(true);
    setError(null);
    try {
      const [evRes, staffRes] = await Promise.all([
        api.get("/events", { per_page: 20 }),
        api.get("/kasir/staff").catch(() => ({ data: { items: [] } })),
      ]);
      setEvents(evRes.data?.items || []);
      setStaff(staffRes.data?.items || []);
    } catch (err) {
      setError(err.message || "Gagal memuat data event agensi.");
    } finally {
      setLoading(false);
    }
  }, [hasAgency]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAgencyData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadAgencyData]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (evSubmitting || !user?.agency_id) return;
    setEvSubmitting(true);
    setEvFeedback(null);

    try {
      const payload = {
        agency_id: user.agency_id,
        event_type: "single",
        name: evName.trim(),
        artist_name: evArtist.trim(),
        venue: evVenue.trim(),
        city: evCity.trim(),
        event_date: evDate,
        event_time: evTime,
        description: evDesc.trim() || undefined,
      };
      if (ttName.trim() && Number(ttPrice) > 0 && Number(ttQuota) > 0) {
        payload.ticket_types = [
          {
            name: ttName.trim(),
            base_price: Number(ttPrice),
            quota: Number(ttQuota),
          },
        ];
      }

      await api.post("/events", payload);
      setEvFeedback({
        type: "success",
        text: `Event "${evName.trim()}" berhasil dibuat dengan status draft.`,
      });
      setEvName("");
      setEvArtist("");
      setEvVenue("");
      setEvCity("");
      setEvDate("");
      setEvDesc("");
      setShowEventForm(false);
      await loadAgencyData();
    } catch (err) {
      setEvFeedback({
        type: "error",
        text: err.message || "Gagal membuat event agensi.",
      });
    } finally {
      setEvSubmitting(false);
    }
  };

  const handleStatusChange = async (eventId, nextStatus) => {
    setEvFeedback(null);
    try {
      await api.patch(`/events/${eventId}/status`, { status: nextStatus });
      setEvFeedback({
        type: "success",
        text: `Status event berhasil diperbarui menjadi ${nextStatus}.`,
      });
      await loadAgencyData();
    } catch (err) {
      setEvFeedback({
        type: "error",
        text: err.message || "Gagal memperbarui status event.",
      });
    }
  };

  const handleRegisterKasir = async (e) => {
    e.preventDefault();
    if (kasirSubmitting) return;
    setKasirSubmitting(true);
    setKasirFeedback(null);

    try {
      const res = await api.post("/kasir/register-kasir", {
        name: kasirName.trim(),
        email: kasirEmail.trim().toLowerCase(),
        phone: kasirPhone.trim() || undefined,
        password: kasirPassword,
      });
      const created = res.data?.user;
      setKasirFeedback({
        type: "success",
        text: `Akun petugas ${created?.email || kasirEmail} berhasil didaftarkan dan langsung bisa login untuk scan gate.`,
      });
      setKasirName("");
      setKasirEmail("");
      setKasirPhone("");
      setKasirPassword("");
      await loadAgencyData();
    } catch (err) {
      setKasirFeedback({
        type: "error",
        text: err.message || "Gagal mendaftarkan petugas baru.",
      });
    } finally {
      setKasirSubmitting(false);
    }
  };

  if (!hasAgency) {
    return (
      <div className="w-full max-w-none min-w-0 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Event yang Ditugaskan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Jadwal operasional pemeriksaan tiket dan lokasi gate penugasan.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <Calendar size={24} className="text-[#0080f2]" />
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            Penugasan agensi belum terhubung
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Akun petugas ini belum terhubung ke agensi tertentu, namun tetap dapat melakukan pemeriksaan dan scan QR tiket pada halaman Scanner.
          </p>
          <Link
            href="/officer/scan"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0080f2] px-4 py-2 text-sm font-medium text-white hover:bg-[#0070d4]"
          >
            <ScanLine size={15} /> Buka Scanner
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-none min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0080f2]">
            {user?.agency_name || `Agency #${user?.agency_id}`}
          </span>
          <h1 className="mt-0.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Event &amp; Tim Petugas Agensi
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isManager
              ? "Anda masuk sebagai Manager Agency. Kelola event agensi dan daftarkan petugas gate/kasir."
              : "Daftar event agensi tempat Anda bertugas untuk operasional scan tiket."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAgencyData}
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            title="Muat ulang"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
          {isManager && (
            <button
              type="button"
              onClick={() => setShowEventForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0080f2] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#0070d4]"
            >
              <Plus size={15} />
              {showEventForm ? "Tutup Form Event" : "Buat Event Agensi"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {evFeedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs font-medium ${
            evFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          {evFeedback.type === "success" ? (
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
          )}
          <span>{evFeedback.text}</span>
        </div>
      )}

      {/* Manager Create Event Form */}
      {isManager && showEventForm && (
        <form
          onSubmit={handleCreateEvent}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Buat Event Baru ({user?.agency_name})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Manager Agency dapat memiliki 1 event aktif dalam satu waktu.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Event *
              </label>
              <input
                type="text"
                required
                value={evName}
                onChange={(e) => setEvName(e.target.value)}
                placeholder="Contoh: Konser Malam Nusantara"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nama Artis / Penampil *
              </label>
              <input
                type="text"
                required
                value={evArtist}
                onChange={(e) => setEvArtist(e.target.value)}
                placeholder="Contoh: Tulus"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Venue *
              </label>
              <input
                type="text"
                required
                value={evVenue}
                onChange={(e) => setEvVenue(e.target.value)}
                placeholder="Contoh: Istora Senayan"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kota *
              </label>
              <input
                type="text"
                required
                value={evCity}
                onChange={(e) => setEvCity(e.target.value)}
                placeholder="Contoh: Jakarta"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tanggal Konser *
              </label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jam Mulai *
              </label>
              <input
                type="time"
                required
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kategori Tiket Awal
              </label>
              <input
                type="text"
                value={ttName}
                onChange={(e) => setTtName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Harga (Rp)
              </label>
              <input
                type="number"
                min={1000}
                value={ttPrice}
                onChange={(e) => setTtPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kuota Tiket
              </label>
              <input
                type="number"
                min={1}
                value={ttQuota}
                onChange={(e) => setTtQuota(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={2}
              value={evDesc}
              onChange={(e) => setEvDesc(e.target.value)}
              placeholder="Detail singkat konser..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEventForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={evSubmitting}
              className="rounded-xl bg-[#0080f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0070d4] disabled:opacity-50"
            >
              {evSubmitting ? "Menyimpan..." : "Simpan Event"}
            </button>
          </div>
        </form>
      )}

      {/* Agency Events List */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Daftar Event Agensi ({events.length})
        </h2>

        {loading ? (
          <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <Calendar size={26} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              Belum ada event terdaftar untuk agensi ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isManager
                ? 'Klik tombol "Buat Event Agensi" di kanan atas untuk membuat event pertama agensi.'
                : "Event agensi akan muncul di sini setelah dibuat oleh Admin atau Manager Agency."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {ev.name}
                      </h3>
                      {ev.artist_name && (
                        <p className="text-xs text-slate-500">{ev.artist_name}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        STATUS_BADGES[ev.status] || STATUS_BADGES.draft
                      }`}
                    >
                      {ev.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-slate-400" />
                      <span>
                        {ev.venue}, {ev.city}
                      </span>
                    </div>
                    {ev.event_date && (
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-slate-400" />
                        <span>
                          {ev.event_date}
                          {ev.event_time ? ` • ${String(ev.event_time).slice(0, 5)}` : ""}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    href="/officer/scan"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0080f2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0070d4]"
                  >
                    <ScanLine size={13} /> Buka Scanner
                  </Link>
                  {isManager && ev.status === "draft" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(ev.id, "on_sale")}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      Aktifkan Penjualan (On Sale)
                    </button>
                  )}
                  {isManager && ev.status !== "finished" && ev.status !== "archived" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(ev.id, "finished")}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Tandai Selesai
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Manager Team / Kasir Registration Section */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users size={17} className="text-[#0080f2]" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Tim Petugas Agensi
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {staff.length} orang
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {member.name}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Mail size={11} /> {member.email}
                    </span>
                    {member.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone size={11} /> {member.phone}
                      </span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-blue-200/60 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-[#0080f2] dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                  {member.is_manager ? "Manager" : "Petugas Gate"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {isManager && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
            <div className="flex items-center gap-2">
              <UserPlus size={17} className="text-[#0080f2]" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Daftarkan Petugas Gate / Kasir Baru
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Petugas yang didaftarkan otomatis terhubung ke {user?.agency_name} dan bisa langsung login.
            </p>

            <form onSubmit={handleRegisterKasir} className="mt-4 space-y-3.5">
              {kasirFeedback && (
                <div
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                    kasirFeedback.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  }`}
                >
                  {kasirFeedback.type === "success" ? (
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  )}
                  <span>{kasirFeedback.text}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Petugas *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={kasirName}
                  onChange={(e) => setKasirName(e.target.value)}
                  placeholder="Nama lengkap petugas gate"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={kasirEmail}
                    onChange={(e) => setKasirEmail(e.target.value)}
                    placeholder="gate@agency.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    No. Telepon (Opsional)
                  </label>
                  <input
                    type="tel"
                    minLength={8}
                    maxLength={20}
                    value={kasirPhone}
                    onChange={(e) => setKasirPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showKasirPwd ? "text" : "password"}
                    required
                    minLength={6}
                    value={kasirPassword}
                    onChange={(e) => setKasirPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 outline-none focus:border-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKasirPwd((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showKasirPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={kasirSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0080f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0070d4] disabled:opacity-50"
              >
                <UserPlus size={14} />
                {kasirSubmitting ? "Mendaftarkan..." : "Daftarkan Petugas"}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
