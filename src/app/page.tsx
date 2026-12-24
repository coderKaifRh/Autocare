"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, useCurrentUser } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Bell,
  Plus,
  Car,
  Clock,
  MessageSquare,
  ArrowRight,
} from "lucide-react";

interface DashboardData {
  settings: {
    shopName: string;
    currencySymbol: string;
  } | null;
  kpis: {
    activeJobsCount: number;
    readyForPickupCount: number;
    awaitingApprovalCount: number;
    lowStockCount: number;
    serviceRemindersCount: number;
    paidRevenue: number;
    pendingRevenue: number;
  };
  activeJobs: Array<{
    id: string;
    jobNumber: string;
    status: string;
    priority: string;
    complaint: string;
    customer: { id: string; name: string; phone: string };
    vehicle: { plateNumber: string; make: string; model: string; year: number };
    mechanic: { name: string } | null;
    bay: { name: string } | null;
    totals: { grandTotal: number };
  }>;
  lowStockParts: Array<{
    id: string;
    sku: string;
    name: string;
    quantityInStock: number;
    minStockLevel: number;
    locationBin: string | null;
  }>;
  bayStatus: Array<{
    id: string;
    name: string;
    type: string;
    occupied: boolean;
    currentJob: {
      id: string;
      jobNumber: string;
      vehicle: string;
      plateNumber: string;
      mechanicName: string;
      status: string;
    } | null;
  }>;
  vehiclesDue: Array<{
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    nextServiceDate: string | null;
    customer: { id: string; name: string; phone: string; whatsappOptIn: boolean };
  }>;
  recentNotifications: Array<{
    id: string;
    channel: string;
    templateType: string;
    messageBody: string;
    status: string;
    createdAt: string;
    customer: { name: string };
    jobCard: { jobNumber: string } | null;
  }>;
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}

function DashboardContent() {
  const user = useCurrentUser();
  const isMechanic = user?.role === "MECHANIC";
  const [data, setData] = useState<DashboardData | null>(null);
  const [toast, setToast] = useState("");

  async function loadDashboard() {
    const res = await fetch("/api/dashboard");
    if (res.ok) {
      setData(await res.json());
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function sendReminder(vehicle: DashboardData["vehiclesDue"][0]) {
    const channel = vehicle.customer.whatsappOptIn ? "WHATSAPP" : "SMS";
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: vehicle.customer.id,
        channel,
        templateType: "SERVICE_REMINDER",
        vehicleLabel: `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.plateNumber})`,
      }),
    });
    if (res.ok) {
      setToast(`Sent ${channel} service reminder to ${vehicle.customer.name}`);
      loadDashboard();
      setTimeout(() => setToast(""), 4000);
    }
  }

  const sym = data?.settings?.currencySymbol || "$";

  return (
    <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {data?.settings?.shopName || "Workshop Command Center"}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {isMechanic
                ? "Your assigned job cards, service bays, and parts availability."
                : "Live overview of bays, active job cards, parts stock, and customer alerts."}
            </p>
          </div>
          {!isMechanic && (
            <div className="flex items-center gap-2.5">
              <Link
                href="/jobs?new=1"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Job Card
              </Link>
            </div>
          )}
        </div>

        {toast && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {toast}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              Active Jobs
              <Wrench className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-900">
              {data?.kpis.activeJobsCount ?? "—"}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {data?.kpis.awaitingApprovalCount ?? 0} awaiting estimate approval
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              Ready for Pickup
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-700">
              {data?.kpis.readyForPickupCount ?? "—"}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Auto-notified via SMS / WhatsApp
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              Low Stock Parts
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-3xl font-bold text-amber-600">
              {data?.kpis.lowStockCount ?? "—"}
            </div>
            <Link
              href="/inventory?lowOnly=true"
              className="mt-1 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium"
            >
              View reorder list <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {!isMechanic && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
                Open Receivables
                <DollarSign className="w-4 h-4 text-slate-700" />
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {data ? `${sym}${data.kpis.pendingRevenue.toLocaleString()}` : "—"}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Collected: {sym}
                {data?.kpis.paidRevenue.toLocaleString() ?? "0"}
              </div>
            </div>
          )}
        </div>

        {/* Bay Occupancy */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Car className="w-4 h-4 text-blue-600" />
              Service Bay Status
            </h2>
            <span className="text-xs text-slate-500">
              {data?.bayStatus.filter((b) => b.occupied).length ?? 0} of{" "}
              {data?.bayStatus.length ?? 0} bays occupied
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data?.bayStatus.map((bay) => (
              <div
                key={bay.id}
                className={`p-3.5 rounded-lg border ${
                  bay.occupied
                    ? "bg-blue-50/50 border-blue-200"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    {bay.name}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      bay.occupied ? "bg-blue-600" : "bg-emerald-500"
                    }`}
                  />
                </div>
                {bay.currentJob ? (
                  <Link
                    href={`/jobs/${bay.currentJob.id}`}
                    className="block mt-2 text-xs text-slate-700 hover:text-blue-700"
                  >
                    <div className="font-semibold">
                      {bay.currentJob.jobNumber} • {bay.currentJob.plateNumber}
                    </div>
                    <div className="text-slate-500 truncate">
                      {bay.currentJob.vehicle}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Tech: {bay.currentJob.mechanicName}
                    </div>
                  </Link>
                ) : (
                  <div className="mt-2 text-xs text-emerald-700 font-medium">
                    Available for check-in
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Job Cards */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Active Job Cards
              </h2>
              <Link
                href="/jobs"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View all jobs →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data?.activeJobs.map((job) => (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="block px-5 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                        {job.jobNumber}
                      </span>
                      <span className="font-semibold text-sm text-slate-900">
                        {job.vehicle.year} {job.vehicle.make} {job.vehicle.model}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        ({job.vehicle.plateNumber})
                      </span>
                      {job.priority === "URGENT" && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                          URGENT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={job.status} />
                      <span className="text-sm font-bold text-slate-900">
                        {sym}
                        {job.totals.grandTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-1">
                    {job.complaint}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500">
                    <span>Customer: {job.customer.name}</span>
                    <span>•</span>
                    <span>Tech: {job.mechanic?.name || "Unassigned"}</span>
                    {job.bay && (
                      <>
                        <span>•</span>
                        <span>{job.bay.name}</span>
                      </>
                    )}
                  </div>
                </Link>
              ))}
              {data && data.activeJobs.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">
                  No active jobs right now. Click &ldquo;New Job Card&rdquo; to check in a vehicle.
                </div>
              )}
            </div>
          </div>

          {/* Right Rail: Low Stock + Reminders + Recent Alerts */}
          <div className="space-y-6">
            {/* Low Stock */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Low Stock Alerts
                </h2>
                <Link
                  href="/inventory"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Restock
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data?.lowStockParts.slice(0, 4).map((part) => (
                  <div
                    key={part.id}
                    className="px-5 py-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {part.name}
                      </div>
                      <div className="text-slate-500 font-mono">
                        {part.sku} {part.locationBin ? `• Bin ${part.locationBin}` : ""}
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">
                      {part.quantityInStock} left
                    </span>
                  </div>
                ))}
                {data && data.lowStockParts.length === 0 && (
                  <div className="p-4 text-xs text-slate-500 text-center">
                    All parts are above minimum stock levels.
                  </div>
                )}
              </div>
            </div>

            {/* Maintenance Reminders (Admin/Advisor only) */}
            {!isMechanic && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-600" />
                    Service Due Reminders
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {data?.vehiclesDue.map((v) => (
                    <div
                      key={v.id}
                      className="px-5 py-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {v.customer.name} • {v.plateNumber}
                        </div>
                        <div className="text-slate-500">
                          {v.year} {v.make} {v.model}
                        </div>
                      </div>
                      <button
                        onClick={() => sendReminder(v)}
                        className="px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold flex items-center gap-1 shrink-0"
                      >
                        <Bell className="w-3 h-3" />
                        Remind
                      </button>
                    </div>
                  ))}
                  {data && data.vehiclesDue.length === 0 && (
                    <div className="p-4 text-xs text-slate-500 text-center">
                      No vehicles due in the next 14 days.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Recent Alerts (Admin/Advisor only) */}
            {!isMechanic && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    Recent SMS / WhatsApp
                  </h2>
                  <Link
                    href="/notifications"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    All logs
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {data?.recentNotifications.slice(0, 3).map((n) => (
                    <div key={n.id} className="px-5 py-3 text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{n.customer.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                          {n.channel} • {n.status}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1 line-clamp-2">
                        {n.messageBody}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
  );
}
