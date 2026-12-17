"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      
      const data = res.data || res.message || res;
      const accessToken = data.access_token || res.access_token;
      const refreshToken = data.refresh_token || res.refresh_token;
      const user = data.user || res.user;

      if (accessToken) {
        api.setSession({
          accessToken,
          refreshToken,
          userData: user,
          remember,
        });

        if (user?.role === "admin") {
          router.push("/admin");
        } else if (user?.role === "officer") {
          router.push("/officer");
        } else {
          router.push("/");
        }
      } else {
        setError("Login gagal: Token tidak diterima dari server.");
      }
    } catch (err) {
      setError(err.message || "Email atau password salah.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-200">
          {error}
        </div>
      )}

      {/* Email */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Email Address
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
        />
      </div>

      {/* Password */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Password
        </label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0080f2] focus:ring-1 focus:ring-[#0080f2]"
        />
      </div>

      {/* Remember */}
      <div className="flex items-center justify-between text-xs">
        <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="rounded border-slate-300 text-[#0080f2] focus:ring-[#0080f2]"
          />
          Remember me
        </label>

        <Link
          href="#"
          className="font-medium text-[#0080f2] hover:underline"
        >
          Forgot Password?
        </Link>
      </div>

      {/* Login Button */}
      <button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-xl bg-[#0080f2] hover:bg-[#0070d4] text-sm font-medium text-white shadow-xs transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? "Memproses..." : "Login"}
      </button>

      {/* Register link */}
      <p className="text-center text-xs text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-[#0080f2] underline hover:text-[#0070d4]"
        >
          Register
        </Link>
      </p>
    </form>
  );
}
