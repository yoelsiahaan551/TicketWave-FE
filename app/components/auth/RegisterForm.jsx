"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";

export default function RegisterForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  // Efek untuk redirect otomatis setelah sukses
  useEffect(() => {
    let timer;
    if (success && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (success && countdown === 0) {
      router.push("/login");
    }
    return () => clearInterval(timer);
  }, [success, countdown, router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Password tidak cocok!");
      return;
    }
    
    setError("");
    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password
      });
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Gagal registrasi.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6 text-center py-4">
        <div className="flex justify-center">
          <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900">Registrasi Berhasil!</h2>
          <p className="text-sm text-slate-600 px-4">
            Akun kamu telah terdaftar. Silakan cek email untuk verifikasi.
          </p>
        </div>
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
          <p className="text-xs text-slate-500">
            Mengalihkan ke halaman login dalam <span className="font-bold text-[#0080f2]">{countdown} detik</span>...
          </p>
        </div>
        <Link 
          href="/login" 
          className="block w-full py-3 bg-[#0080f2] text-white rounded-xl font-medium hover:bg-[#0070d4] transition"
        >
          Login Sekarang
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-200">
          {error}
        </div>
      )}

      {/* Full Name */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Full Name</label>
        <input
          type="text"
          name="name"
          required
          value={formData.name}
          onChange={handleChange}
          placeholder="Nama Lengkap"
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Email Address</label>
        <input
          type="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
        />
      </div>

      {/* Phone */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Phone Number</label>
        <input
          type="text"
          name="phone"
          required
          value={formData.phone}
          onChange={handleChange}
          placeholder="08123456789"
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Password */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Password</label>
          <input
            type="password"
            name="password"
            required
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
          />
        </div>

        {/* Confirm Password */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Confirm</label>
          <input
            type="password"
            name="confirmPassword"
            required
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
            className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 h-11 w-full rounded-xl bg-[#0080f2] hover:bg-[#0070d4] text-sm font-medium text-white transition shadow-sm disabled:opacity-60"
      >
        {loading ? "Mendaftar..." : "Buat Akun"}
      </button>

      <p className="text-center text-xs text-slate-500">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-[#0080f2] hover:underline">Login</Link>
      </p>
    </form>
  );
}
