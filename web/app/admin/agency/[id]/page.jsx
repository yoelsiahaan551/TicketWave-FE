"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Building2,
  RefreshCw,
  UserPlus,
  ShieldCheck,
  Mail,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Users,
} from "lucide-react";
import api from "@/app/lib/api";

export default function AgencyDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, agency: null, error: null });
  const [attempt, setAttempt] = useState(0);

  // Officer creation form state
  const [officerName, setOfficerName] = useState("");
  const [officerEmail, setOfficerEmail] = useState("");
  const [officerPhone, setOfficerPhone] = useState("");
  const [officerPassword, setOfficerPassword] = useState("");
  const [isManager, setIsManager] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [createSuccess, setCreateSuccess] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/agencies/${id}`)
      .then((response) => {
        if (!response.data?.id) throw new Error("Detail agency tidak tersedia.");
        if (active) setResult({ id, agency: response.data, error: null });
      })
      .catch((error) => {
        if (active)
          setResult({
            id,
            agency: null,
            error: error.message || "Gagal memuat agency.",
          });
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const loading = result.id !== id;
  const agency = loading ? null : result.agency;
  const officers = agency?.officers || (agency?.officer ? [agency.officer] : []);

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    if (creating || !agency) return;

    setCreateError(null);
    setCreateSuccess(null);

    const trimmedName = officerName.trim();
    const trimmedEmail = officerEmail.trim().toLowerCase();
    const trimmedPhone = officerPhone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setCreateError("Nama petugas harus 2–120 karakter.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setCreateError("Masukkan alamat email yang valid.");
      return;
    }
    if (officerPassword.length < 6) {
      setCreateError("Password minimal 6 karakter.");
      return;
    }
    if (trimmedPhone && (trimmedPhone.length < 8 || trimmedPhone.length > 20)) {
      setCreateError("Nomor telepon harus 8–20 karakter.");
      return;
    }

    setCreating(true);
    try {
      const res = await api.post(`/agencies/${agency.id}/manager`, {
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone || undefined,
        password: officerPassword,
        is_manager: isManager,
      });

      const updatedAgency = res.data?.agency;
      const createdUser = res.data?.user;

      if (updatedAgency) {
        setResult({ id, agency: updatedAgency, error: null });
      } else {
        setAttempt((v) => v + 1);
      }

      setCreateSuccess(
        `Akun ${createdUser?.is_manager ? "Manager Agency" : "Petugas Lapangan"} (${createdUser?.email || trimmedEmail}) berhasil dibuat dan langsung aktif untuk login.`
      );
      setOfficerName("");
      setOfficerEmail("");
      setOfficerPhone("");
      setOfficerPassword("");
    } catch (err) {
      setCreateError(err.message || "Gagal membuat akun petugas untuk agency ini.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/admin/agency"
        className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-[#0080f2]"
      >
        <ArrowLeft size={15} />
        Kembali ke Daftar Agency
      </Link>

      {loading && (
        <p role="status" className="text-sm text-slate-500">
          Memuat detail agency…
        </p>
      )}

      {!loading && result.error && (
        <div
          role="alert"
          className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"
        >
          <p>{result.error}</p>
          <button
            type="button"
            onClick={() => {
              setResult({ id: null, agency: null, error: null });
              setAttempt((value) => value + 1);
            }}
            className="mt-3 inline-flex items-center gap-2 text-sm text-[#0080f2]"
          >
            <RefreshCw size={15} />
            Coba lagi
          </button>
        </div>
      )}

      {agency && (
        <>
          {/* Agency Profile Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-4">
              {agency.logo_url ? (
                <Image
                  src={agency.logo_url}
                  width={64}
                  height={64}
                  unoptimized
                  alt={agency.name}
                  className="h-16 w-16 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50 text-[#0080f2] dark:bg-blue-950/40">
                  <Building2 size={32} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {agency.name}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      agency.has_officer_account
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {agency.has_officer_account
                      ? `${officers.length || 1} Akun Petugas Terhubung`
                      : "Belum Ada Akun Petugas"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">Agency #{agency.id}</p>
              </div>
              <Link
                href={`/admin/agency/${agency.id}/edit`}
                className="rounded-xl bg-[#0080f2] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#0070d4]"
              >
                Edit Agency
              </Link>
            </div>

            <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Penanggung jawab (PIC)", agency.pic_name],
                ["Email", agency.email],
                ["Telepon", agency.phone],
                ["Alamat", agency.address],
                [
                  "Akun petugas",
                  agency.has_officer_account
                    ? `Terhubung (${officers.length || 1} akun)`
                    : "Belum terhubung",
                ],
                [
                  "Terdaftar",
                  agency.created_at
                    ? new Date(agency.created_at).toLocaleDateString("id-ID")
                    : null,
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Officer Accounts Management Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Existing Officers List */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-[#0080f2]" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Daftar Akun Petugas Agency
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {officers.length} akun
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Akun petugas yang dibuat di sini otomatis terverifikasi dan dapat langsung login ke portal Officer.
              </p>

              {officers.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-800/30">
                  <ShieldCheck
                    size={28}
                    className="mx-auto text-slate-300 dark:text-slate-600"
                  />
                  <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    Belum ada akun petugas untuk agency ini
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Gunakan formulir di samping untuk membuat akun Manager Agency atau Petugas Lapangan.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {officers.map((off) => (
                    <div
                      key={off.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {off.name}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <Mail size={12} className="text-slate-400" />
                              {off.email}
                            </span>
                            {off.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone size={12} className="text-slate-400" />
                                {off.phone}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            off.is_manager
                              ? "border border-blue-200 bg-blue-50 text-[#0080f2] dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-300"
                              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          }`}
                        >
                          {off.is_manager ? "Manager Agency" : "Petugas Lapangan"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Create Officer Account Form */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
              <div className="flex items-center gap-2">
                <UserPlus size={18} className="text-[#0080f2]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Buat Akun Petugas Baru
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Terhubung ke{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  POST /api/agencies/{agency.id}/manager
                </code>
              </p>

              <form onSubmit={handleCreateOfficer} className="mt-4 space-y-4">
                {createError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{createError}</span>
                  </div>
                )}

                {createSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                    <span>{createSuccess}</span>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nama Lengkap Petugas *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={officerName}
                    onChange={(e) => setOfficerName(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Email Login *
                    </label>
                    <input
                      type="email"
                      required
                      value={officerEmail}
                      onChange={(e) => setOfficerEmail(e.target.value)}
                      placeholder="petugas@agency.com"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Nomor Telepon (Opsional)
                    </label>
                    <input
                      type="tel"
                      minLength={8}
                      maxLength={20}
                      value={officerPhone}
                      onChange={(e) => setOfficerPhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Password Awal *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={officerPassword}
                      onChange={(e) => setOfficerPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-10 text-xs text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Hak Akses Petugas
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsManager(true)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                        isManager
                          ? "border-[#0080f2] bg-blue-50/70 text-[#0080f2] dark:bg-blue-950/40 dark:text-blue-300"
                          : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      <p className="font-semibold">Manager Agency</p>
                      <p className="mt-0.5 text-[10px] opacity-80">
                        Scan tiket, buat event agensi &amp; tambah kasir
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsManager(false)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                        !isManager
                          ? "border-[#0080f2] bg-blue-50/70 text-[#0080f2] dark:bg-blue-950/40 dark:text-blue-300"
                          : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      <p className="font-semibold">Petugas Lapangan</p>
                      <p className="mt-0.5 text-[10px] opacity-80">
                        Khusus scan QR &amp; validasi check-in gate
                      </p>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0080f2] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0070d4] disabled:opacity-50"
                >
                  <UserPlus size={15} />
                  {creating ? "Membuat Akun..." : "Buat Akun Petugas"}
                </button>
              </form>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
