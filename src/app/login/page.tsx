"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Car,
  Lock,
  Mail,
  ArrowRight,
  Wrench,
  Package,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(loginEmail: string, loginPass: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      router.replace("/");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-800/40">
        {/* Left Brand Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-900 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-blue-500/15 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <Car className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">AutoCare Pro</h1>
                <p className="text-xs text-blue-200/80">Service Center OS</p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug tracking-tight">
              Run your workshop bays, parts &amp; customer alerts in one place.
            </h2>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
              Built for modern auto repair shops to eliminate paper job cards and speed up vehicle handovers.
            </p>
          </div>

          <div className="relative z-10 mt-8 space-y-3">
            <div className="flex items-center gap-3 text-xs text-slate-200 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
              <Wrench className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Digital job cards &amp; live bay assignments</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-200 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
              <Package className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Auto-deducting parts inventory &amp; stock alerts</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-200 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
              <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Instant WhatsApp &amp; SMS pickup notifications</span>
            </div>
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center bg-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Staff Sign In</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Enter your workshop credentials to continue.
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Secure Portal
            </span>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email / Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email or username"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm shadow-blue-600/20 transition-colors"
            >
              {loading ? "Signing in..." : "Sign In to Workshop"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
