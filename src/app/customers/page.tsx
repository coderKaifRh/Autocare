"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Bell, Car, ExternalLink, Plus, Search, Users, X } from "lucide-react";
import { buildWhatsAppWebUrl } from "@/lib/whatsappLink";

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  whatsappOptIn: boolean;
  smsOptIn: boolean;
  vehicles: Array<{
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    mileage: number;
    nextServiceDate: string | null;
  }>;
  jobCards: Array<{
    id: string;
    jobNumber: string;
    status: string;
    checkedInAt: string;
    complaint: string;
    vehicle: { plateNumber: string; make: string; model: string };
  }>;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("2022");
  const [mileage, setMileage] = useState("25000");

  async function loadCustomers(q = search) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/customers?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers);
    }
  }

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        email,
        vehicle: plateNumber
          ? {
              plateNumber,
              make,
              model,
              year: Number(year),
              mileage: Number(mileage),
            }
          : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add customer");
      return;
    }
    setShowAdd(false);
    setName("");
    setPhone("");
    setEmail("");
    setPlateNumber("");
    setMake("");
    setModel("");
    loadCustomers();
  }

  async function sendReminder(c: CustomerRow, v: CustomerRow["vehicles"][0]) {
    const channel = c.whatsappOptIn ? "WHATSAPP" : "SMS";
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: c.id,
        channel,
        templateType: "SERVICE_REMINDER",
        vehicleLabel: `${v.year} ${v.make} ${v.model} (${v.plateNumber})`,
      }),
    });
    if (res.ok) {
      setToast(`Sent ${channel} maintenance reminder to ${c.name}`);
      setTimeout(() => setToast(""), 4000);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Customers & Vehicles
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Complete vehicle service history, mileage tracking, and maintenance reminders.
            </p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Customer & Vehicle
          </button>
        </div>

        {toast && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {toast}
          </div>
        )}

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadCustomers(e.target.value);
              }}
              placeholder="Search customer name, phone, or license plate..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {customers.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {c.phone} {c.email ? `• ${c.email}` : ""}
                  </p>
                </div>
                <div className="flex gap-1.5 text-[10px] font-bold">
                  {c.whatsappOptIn && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      WhatsApp
                    </span>
                  )}
                  {c.smsOptIn && (
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      SMS
                    </span>
                  )}
                </div>
              </div>

              {/* Vehicles */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Registered Vehicles
                </div>
                {c.vehicles.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <Car className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900">
                          {v.year} {v.make} {v.model}{" "}
                          <span className="font-mono text-blue-700">
                            ({v.plateNumber})
                          </span>
                        </div>
                        <div className="text-slate-500">
                          {v.mileage.toLocaleString()} mi
                          {v.nextServiceDate
                            ? ` • Next service: ${new Date(
                                v.nextServiceDate
                              ).toLocaleDateString()}`
                            : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildWhatsAppWebUrl(
                          c.phone,
                          `Hi ${c.name.split(" ")[0]}, friendly reminder from AutoCare Pro: Your ${v.year} ${v.make} ${v.model} (${v.plateNumber}) is due for scheduled maintenance. Reply to book your bay!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded bg-green-50 border border-green-200 hover:bg-green-100 text-green-800 font-semibold flex items-center gap-1"
                        title="Open pre-filled WhatsApp message"
                      >
                        <ExternalLink className="w-3 h-3" />
                        WhatsApp
                      </a>
                      <button
                        onClick={() => sendReminder(c, v)}
                        className="px-2.5 py-1.5 rounded bg-white border border-slate-200 hover:bg-blue-50 hover:text-blue-700 font-semibold flex items-center gap-1"
                      >
                        <Bell className="w-3 h-3" />
                        Remind
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Job History */}
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Recent Service History ({c.jobCards.length})
                </div>
                <div className="space-y-1.5">
                  {c.jobCards.slice(0, 3).map((j) => (
                    <Link
                      key={j.id}
                      href={`/jobs/${j.id}`}
                      className="flex items-center justify-between text-xs p-2 rounded hover:bg-slate-50 border border-transparent hover:border-slate-200"
                    >
                      <div className="truncate pr-2">
                        <span className="font-mono font-bold text-blue-700 mr-2">
                          {j.jobNumber}
                        </span>
                        <span className="text-slate-700">{j.complaint}</span>
                      </div>
                      <StatusBadge status={j.status} />
                    </Link>
                  ))}
                  {c.jobCards.length === 0 && (
                    <p className="text-xs text-slate-400">No service visits yet.</p>
                  )}
                </div>
              </div>
            </div>
          ))}
          {customers.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-slate-500 bg-white rounded-xl border border-slate-200">
              <Users className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              No customers match your search.
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">New Customer & Vehicle</h3>
              <button onClick={() => setShowAdd(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-6 space-y-3.5">
              {error && (
                <div className="p-2.5 rounded bg-rose-50 text-rose-700 text-xs">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone (SMS / WhatsApp)
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+15551234567"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <div className="text-xs font-bold text-slate-500 uppercase mb-2">
                  Primary Vehicle
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      License Plate
                    </label>
                    <input
                      required
                      value={plateNumber}
                      onChange={(e) => setPlateNumber(e.target.value)}
                      placeholder="ABC-1234"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Make
                    </label>
                    <input
                      required
                      value={make}
                      onChange={(e) => setMake(e.target.value)}
                      placeholder="Toyota"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Model
                    </label>
                    <input
                      required
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      placeholder="Corolla"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="mt-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Mileage
                  </label>
                  <input
                    type="number"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 text-sm bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
