"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, useCurrentUser } from "@/components/AppShell";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { Plus, Search, Wrench, X } from "lucide-react";

interface JobSummary {
  id: string;
  jobNumber: string;
  status: string;
  priority: string;
  complaint: string;
  paymentStatus: string;
  checkedInAt: string;
  customer: { id: string; name: string; phone: string };
  vehicle: { id: string; plateNumber: string; make: string; model: string; year: number };
  mechanic: { id: string; name: string } | null;
  bay: { id: string; name: string } | null;
  totals: { grandTotal: number };
}

interface CustomerOption {
  id: string;
  name: string;
  phone: string;
  vehicles: Array<{
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    mileage: number;
  }>;
}

const STATUS_TABS = [
  "ALL",
  "CHECKED_IN",
  "DIAGNOSING",
  "AWAITING_APPROVAL",
  "IN_PROGRESS",
  "READY",
  "COMPLETED",
];

export default function JobsPage() {
  return (
    <AppShell>
      <JobsContent />
    </AppShell>
  );
}

function JobsContent() {
  const user = useCurrentUser();
  const isMechanic = user?.role === "MECHANIC";
  const router = useRouter();
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  // New job form state
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [mechanics, setMechanics] = useState<Array<{ id: string; name: string }>>([]);
  const [bays, setBays] = useState<Array<{ id: string; name: string }>>([]);

  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [mechanicId, setMechanicId] = useState("");
  const [bayId, setBayId] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [complaint, setComplaint] = useState("");
  const [odometerIn, setOdometerIn] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("1.5");
  const [sendCheckInAlert, setSendCheckInAlert] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  async function loadJobs(status = statusFilter, q = search) {
    const params = new URLSearchParams();
    if (status !== "ALL") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/jobs?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs);
    }
  }

  async function loadFormOptions() {
    const [custRes, setRes] = await Promise.all([
      fetch("/api/customers"),
      fetch("/api/settings"),
    ]);
    if (custRes.ok) {
      const cData = await custRes.json();
      setCustomers(cData.customers);
      if (cData.customers.length > 0 && !selectedCustomerId) {
        const first = cData.customers[0];
        setSelectedCustomerId(first.id);
        if (first.vehicles.length > 0) {
          setSelectedVehicleId(first.vehicles[0].id);
          setOdometerIn(String(first.vehicles[0].mileage || 0));
        }
      }
    }
    if (setRes.ok) {
      const sData = await setRes.json();
      setBays(sData.bays || []);
      setMechanics((sData.staff || []).filter((s: { role: string }) => s.role === "MECHANIC"));
    }
  }

  useEffect(() => {
    loadJobs();
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1") {
      setShowNewModal(true);
      loadFormOptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openNewModal() {
    setShowNewModal(true);
    loadFormOptions();
  }

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomerId,
          vehicleId: selectedVehicleId,
          mechanicId: mechanicId || null,
          bayId: bayId || null,
          priority,
          complaint,
          odometerIn: Number(odometerIn) || 0,
          estimatedHours: Number(estimatedHours) || 1,
          sendCheckInAlert,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to create job card");
        setCreating(false);
        return;
      }
      setShowNewModal(false);
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setFormError("Network error");
      setCreating(false);
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isMechanic ? "My Assigned Job Cards" : "Digital Job Cards"}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {isMechanic
                ? "Update repair status, diagnosis notes, and parts/labor used."
                : "Track vehicle check-ins, mechanic assignments, repair estimates, and pickup alerts."}
            </p>
          </div>
          {!isMechanic && (
            <button
              onClick={openNewModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Job Card
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadJobs(statusFilter, e.target.value);
                }}
                placeholder="Search by Job #, plate, customer name, phone, or complaint..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setStatusFilter(tab);
                  loadJobs(tab, search);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Job #</th>
                <th className="py-3 px-4">Vehicle & Plate</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Mechanic / Bay</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Estimate / Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  onClick={() => router.push(`/jobs/${job.id}`)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                    <Link href={`/jobs/${job.id}`}>{job.jobNumber}</Link>
                    {job.priority === "URGENT" && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                        URGENT
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">
                      {job.vehicle.year} {job.vehicle.make} {job.vehicle.model}
                    </div>
                    <div className="text-xs font-mono text-slate-500">
                      {job.vehicle.plateNumber}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{job.customer.name}</div>
                    <div className="text-xs text-slate-500">{job.customer.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">
                      {job.mechanic?.name || "Unassigned"}
                    </div>
                    <div>{job.bay?.name || "No bay"}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="py-3.5 px-4">
                    <PaymentBadge status={job.paymentStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                    ${job.totals.grandTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    <Wrench className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No job cards match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Job Card Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Check In Vehicle — New Job Card</h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Customer
                  </label>
                  <select
                    required
                    value={selectedCustomerId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setSelectedCustomerId(cid);
                      const cust = customers.find((c) => c.id === cid);
                      if (cust && cust.vehicles.length > 0) {
                        setSelectedVehicleId(cust.vehicles[0].id);
                        setOdometerIn(String(cust.vehicles[0].mileage || 0));
                      } else {
                        setSelectedVehicleId("");
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle
                  </label>
                  <select
                    required
                    value={selectedVehicleId}
                    onChange={(e) => {
                      setSelectedVehicleId(e.target.value);
                      const v = activeCustomer?.vehicles.find((x) => x.id === e.target.value);
                      if (v) setOdometerIn(String(v.mileage || 0));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {activeCustomer?.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} — {v.year} {v.make} {v.model}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assign Mechanic
                  </label>
                  <select
                    value={mechanicId}
                    onChange={(e) => setMechanicId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="">Unassigned</option>
                    {mechanics.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Bay
                  </label>
                  <select
                    value={bayId}
                    onChange={(e) => setBayId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="">No Bay Assigned</option>
                    {bays.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Odometer
                  </label>
                  <input
                    type="number"
                    value={odometerIn}
                    onChange={(e) => setOdometerIn(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Est. Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Complaint / Requested Service
                </label>
                <textarea
                  required
                  rows={3}
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  placeholder="e.g. Brake noise on front left wheel, 60k oil & filter service..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={sendCheckInAlert}
                  onChange={(e) => setSendCheckInAlert(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Automatically send check-in confirmation via WhatsApp/SMS
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-60"
                >
                  {creating ? "Creating..." : "Create Job Card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
