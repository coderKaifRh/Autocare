"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell, useCurrentUser } from "@/components/AppShell";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Plus,
  Printer,
  Trash2,
  Send,
  Wrench,
} from "lucide-react";
import { buildWhatsAppWebUrl } from "@/lib/whatsappLink";

interface PartOption {
  id: string;
  sku: string;
  name: string;
  quantityInStock: number;
  sellPrice: number;
}

interface JobDetail {
  id: string;
  jobNumber: string;
  status: string;
  priority: string;
  complaint: string;
  diagnosisNotes: string | null;
  odometerIn: number;
  estimatedHours: number;
  actualHours: number;
  taxRate: number;
  discountAmount: number;
  paymentStatus: string;
  paidAmount: number;
  paymentMethod: string | null;
  readyNotifiedAt: string | null;
  checkedInAt: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    whatsappOptIn: boolean;
  };
  vehicle: {
    id: string;
    plateNumber: string;
    vin: string | null;
    make: string;
    model: string;
    year: number;
    mileage: number;
  };
  mechanic: { id: string; name: string } | null;
  bay: { id: string; name: string } | null;
  lineItems: Array<{
    id: string;
    type: string;
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    deductedFromStock: boolean;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    templateType: string;
    messageBody: string;
    status: string;
    createdAt: string;
  }>;
  totals: {
    partsSubtotal: number;
    laborSubtotal: number;
    subtotal: number;
    taxAmount: number;
    grandTotal: number;
  };
}

const WORKFLOW_STATUSES = [
  "CHECKED_IN",
  "DIAGNOSING",
  "AWAITING_APPROVAL",
  "IN_PROGRESS",
  "READY",
  "COMPLETED",
];

export default function JobDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading job card...
        </div>
      }
    >
      <AppShell>
        <JobDetailContent />
      </AppShell>
    </Suspense>
  );
}

function JobDetailContent() {
  const user = useCurrentUser();
  const isMechanic = user?.role === "MECHANIC";
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [parts, setParts] = useState<PartOption[]>([]);
  const [mechanics, setMechanics] = useState<Array<{ id: string; name: string }>>([]);
  const [bays, setBays] = useState<Array<{ id: string; name: string }>>([]);
  const [shopInfo, setShopInfo] = useState<{
    shopName: string;
    shopPhone: string;
    shopAddress: string;
    currencySymbol: string;
    laborHourlyRate: number;
  } | null>(null);

  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [notes, setNotes] = useState("");

  // Add item form
  const [itemType, setItemType] = useState<"PART" | "LABOR">("PART");
  const [selectedPartId, setSelectedPartId] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [itemPrice, setItemPrice] = useState("85");

  async function loadAll() {
    const [jobRes, partsRes, settingsRes] = await Promise.all([
      fetch(`/api/jobs/${id}`),
      fetch("/api/parts"),
      fetch("/api/settings"),
    ]);

    if (jobRes.ok) {
      const jData = await jobRes.json();
      setJob(jData.job);
      setNotes(jData.job.diagnosisNotes || "");
    }
    if (partsRes.ok) {
      const pData = await partsRes.json();
      setParts(pData.parts);
      if (pData.parts.length > 0 && !selectedPartId) {
        setSelectedPartId(pData.parts[0].id);
        setItemDesc(pData.parts[0].name);
        setItemPrice(String(pData.parts[0].sellPrice));
      }
    }
    if (settingsRes.ok) {
      const sData = await settingsRes.json();
      setShopInfo(sData.settings);
      setBays(sData.bays || []);
      setMechanics((sData.staff || []).filter((s: { role: string }) => s.role === "MECHANIC"));
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function showToast(msg: string) {
    setToast(msg);
    setErrorMsg("");
    setTimeout(() => setToast(""), 5000);
  }

  async function updateJob(patch: Record<string, unknown>, successText?: string) {
    setErrorMsg("");
    const res = await fetch(`/api/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Update failed");
      return;
    }
    setJob(data.job);
    if (data.autoNotification) {
      showToast(
        `Marked READY & auto-sent ${data.autoNotification.channel} alert: "${data.autoNotification.messageBody}"`
      );
    } else if (successText) {
      showToast(successText);
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch(`/api/jobs/${id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: itemType,
        partId: itemType === "PART" ? selectedPartId : null,
        description: itemDesc,
        quantity: Number(itemQty),
        unitPrice: Number(itemPrice),
        deductStock: itemType === "PART",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to add item");
      return;
    }
    showToast(`Added ${itemType === "PART" ? "part (stock deducted)" : "labor"} to job card.`);
    loadAll();
  }

  async function handleRemoveItem(itemId: string) {
    const res = await fetch(`/api/jobs/${id}/items?itemId=${itemId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Line item removed (part stock restored if applicable).");
      loadAll();
    }
  }

  async function sendManualAlert(
    templateType: "CAR_READY" | "ESTIMATE_APPROVAL",
    channel: "WHATSAPP" | "SMS"
  ) {
    if (!job) return;
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: job.customer.id,
        jobCardId: job.id,
        channel,
        templateType,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(`${channel} ${templateType.replace("_", " ")} sent: "${data.log.messageBody}"`);
      loadAll();
    }
  }

  if (!job) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Loading job card...
      </div>
    );
  }

  const sym = shopInfo?.currencySymbol || "$";
  const shopName = shopInfo?.shopName || "AutoCare Pro Service Center";
  const firstName = job.customer.name.split(" ")[0];
  const carLabel = `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.plateNumber})`;
  const freeReadyMsg = `Hi ${firstName}! Good news from ${shopName}: Your ${carLabel} is READY for pickup! Job #${job.jobNumber} total: ${sym}${job.totals.grandTotal.toFixed(2)}. See you soon!`;
  const freeEstimateMsg = `Hi ${firstName}, your repair estimate for ${carLabel} (Job #${job.jobNumber}) is ${sym}${job.totals.grandTotal.toFixed(2)} (incl. tax). Reply YES to approve work.`;

  return (
    <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/jobs"
              className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900 font-mono">
                  {job.jobNumber}
                </h1>
                <StatusBadge status={job.status} />
                <PaymentBadge status={job.paymentStatus} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Checked in {new Date(job.checkedInAt).toLocaleString()} • Odometer:{" "}
                {job.odometerIn.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isMechanic && (
              <>
                <button
                  onClick={() => sendManualAlert("ESTIMATE_APPROVAL", "WHATSAPP")}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Estimate (API)
                </button>
                <a
                  href={buildWhatsAppWebUrl(job.customer.phone, freeReadyMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in WhatsApp
                </a>
              </>
            )}
            <button
              onClick={() => updateJob({ status: "READY" })}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isMechanic ? "Mark Ready" : "Mark Ready & Notify"}
            </button>
            {!isMechanic && (
              <button
                onClick={() => window.print()}
                className="px-3 py-2 text-xs font-semibold rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </button>
            )}
          </div>
        </div>

        {toast && (
          <div className="no-print p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {toast}
          </div>
        )}
        {errorMsg && (
          <div className="no-print p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {/* Status Stepper */}
        <div className="no-print bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Workshop Workflow Stage
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {WORKFLOW_STATUSES.map((st) => (
              <button
                key={st}
                onClick={() => updateJob({ status: st }, `Status updated to ${st}`)}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                  job.status === st
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {st.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Printable Invoice / Job Sheet */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 lg:p-8 print-full space-y-6">
          {/* Shop & Customer Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between gap-6 border-b border-slate-200 pb-6">
            <div>
              <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Wrench className="w-5 h-5 text-blue-600" />
                {shopInfo?.shopName || "AutoCare Pro Service Center"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {shopInfo?.shopAddress} • {shopInfo?.shopPhone}
              </p>
              <div className="mt-4">
                <div className="text-[11px] font-bold text-slate-400 uppercase">
                  Customer
                </div>
                <div className="font-semibold text-slate-900">{job.customer.name}</div>
                <div className="text-xs text-slate-600">{job.customer.phone}</div>
                {job.customer.email && (
                  <div className="text-xs text-slate-500">{job.customer.email}</div>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-bold text-slate-400 uppercase">
                Repair Order / Invoice
              </div>
              <div className="text-xl font-bold font-mono text-slate-900">
                {job.jobNumber}
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-900">
                {job.vehicle.year} {job.vehicle.make} {job.vehicle.model}
              </div>
              <div className="text-xs font-mono text-slate-600">
                Plate: {job.vehicle.plateNumber}
                {job.vehicle.vin ? ` • VIN: ${job.vehicle.vin}` : ""}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Odometer In: {job.odometerIn.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Assignment & Diagnosis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-bold text-slate-500 uppercase mb-1">
                Customer Complaint
              </div>
              <p className="text-sm text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200">
                {job.complaint}
              </p>

              {!isMechanic && (
                <div className="mt-4 no-print grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Assigned Mechanic
                    </label>
                    <select
                      value={job.mechanic?.id || ""}
                      onChange={(e) =>
                        updateJob({ mechanicId: e.target.value }, "Mechanic updated")
                      }
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Service Bay
                    </label>
                    <select
                      value={job.bay?.id || ""}
                      onChange={(e) =>
                        updateJob({ bayId: e.target.value }, "Service bay updated")
                      }
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                    >
                      <option value="">No Bay</option>
                      {bays.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-bold text-slate-500 uppercase mb-1">
                Technician Diagnosis & Work Performed
              </div>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter inspection findings, OBD codes, and repair notes..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => updateJob({ diagnosisNotes: notes }, "Diagnosis notes saved")}
                className="no-print mt-2 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                Save Notes
              </button>
            </div>
          </div>

          {/* Line Items Table */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Parts & Labor Breakdown
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4 text-right">Qty / Hrs</th>
                    <th className="py-2.5 px-4 text-right">Unit Price</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 no-print" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {job.lineItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            item.type === "PART"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-purple-50 text-purple-700"
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {item.description}
                      </td>
                      <td className="py-2.5 px-4 text-right">{item.quantity}</td>
                      <td className="py-2.5 px-4 text-right">
                        {sym}
                        {item.unitPrice.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold">
                        {sym}
                        {item.totalPrice.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right no-print">
                        <button
                          onClick={() => handleRemoveItem(item.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add Part / Labor Form */}
            <form
              onSubmit={handleAddItem}
              className="no-print mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Type
                </label>
                <select
                  value={itemType}
                  onChange={(e) => {
                    const t = e.target.value as "PART" | "LABOR";
                    setItemType(t);
                    if (t === "LABOR") {
                      setItemDesc("Diagnostic / Mechanical Labor");
                      setItemPrice(String(shopInfo?.laborHourlyRate ?? 85));
                    } else if (parts.length > 0) {
                      const p = parts.find((x) => x.id === selectedPartId) || parts[0];
                      setSelectedPartId(p.id);
                      setItemDesc(p.name);
                      setItemPrice(String(p.sellPrice));
                    }
                  }}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="PART">Part (Inventory)</option>
                  <option value="LABOR">Labor</option>
                </select>
              </div>

              {itemType === "PART" ? (
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Select Part (Auto-deducts stock)
                  </label>
                  <select
                    value={selectedPartId}
                    onChange={(e) => {
                      setSelectedPartId(e.target.value);
                      const p = parts.find((x) => x.id === e.target.value);
                      if (p) {
                        setItemDesc(p.name);
                        setItemPrice(String(p.sellPrice));
                      }
                    }}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {parts.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.sku}] {p.name} ({p.quantityInStock} in stock — {sym}
                        {p.sellPrice})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Labor Description
                  </label>
                  <input
                    type="text"
                    required
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {itemType === "PART" ? "Qty" : "Hours"}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Unit Price ({sym})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  disabled={isMechanic}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </form>
          </div>

          {/* Totals & Payment */}
          <div className="flex flex-col sm:flex-row sm:justify-between gap-6 pt-4 border-t border-slate-200">
            {!isMechanic ? (
              <div className="no-print space-y-2">
                <div className="text-xs font-bold text-slate-500 uppercase">
                  Payment & Checkout
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      updateJob(
                        {
                          paymentStatus: "PAID",
                          paidAmount: job.totals.grandTotal,
                          paymentMethod: "CARD",
                          status: "COMPLETED",
                        },
                        "Payment recorded & job marked COMPLETED"
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg"
                  >
                    Mark Paid (Card) & Complete
                  </button>
                  <button
                    onClick={() =>
                      updateJob(
                        {
                          paymentStatus: "PAID",
                          paidAmount: job.totals.grandTotal,
                          paymentMethod: "CASH",
                          status: "COMPLETED",
                        },
                        "Cash payment recorded & job marked COMPLETED"
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
                  >
                    Mark Paid (Cash)
                  </button>
                </div>
              </div>
            ) : (
              <div />
            )}

            <div className="w-full sm:w-72 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Parts Subtotal</span>
                <span>
                  {sym}
                  {job.totals.partsSubtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Labor Subtotal</span>
                <span>
                  {sym}
                  {job.totals.laborSubtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax ({job.taxRate}%)</span>
                <span>
                  {sym}
                  {job.totals.taxAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span>
                  {sym}
                  {job.totals.grandTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Notification History for this Job (Admin/Advisor only) */}
        {!isMechanic && (
          <div className="no-print bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Customer SMS / WhatsApp Alerts for {job.jobNumber}
              </h3>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildWhatsAppWebUrl(job.customer.phone, freeEstimateMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-amber-800 hover:bg-amber-100 inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  Estimate via WhatsApp
                </a>
                <button
                  onClick={() => sendManualAlert("CAR_READY", "WHATSAPP")}
                  className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                >
                  Send WhatsApp Ready Alert
                </button>
                <button
                  onClick={() => sendManualAlert("CAR_READY", "SMS")}
                  className="px-2.5 py-1 text-xs font-semibold rounded bg-blue-50 text-blue-700 hover:bg-blue-100"
                >
                  Send SMS Ready Alert
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {job.notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-slate-800 mr-2">
                      [{n.channel}] {n.templateType}
                    </span>
                    <span className="text-slate-600">{n.messageBody}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                    {n.status} • {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
              {job.notifications.length === 0 && (
                <p className="text-xs text-slate-500">No alerts sent for this job yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
  );
}
