"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ExternalLink, MessageSquare, Send, X } from "lucide-react";
import { buildWhatsAppWebUrl } from "@/lib/whatsappLink";

interface NotificationRow {
  id: string;
  channel: string;
  recipientPhone: string;
  templateType: string;
  messageBody: string;
  status: string;
  providerMessageId: string | null;
  errorMessage: string | null;
  createdAt: string;
  customer: { id: string; name: string };
  jobCard: { id: string; jobNumber: string } | null;
}

export default function NotificationsPage() {
  const [logs, setLogs] = useState<NotificationRow[]>([]);
  const [mode, setMode] = useState("demo");
  const [showCompose, setShowCompose] = useState(false);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; phone: string }>>([]);
  const [customerId, setCustomerId] = useState("");
  const [channel, setChannel] = useState<"WHATSAPP" | "SMS">("WHATSAPP");
  const [templateType, setTemplateType] = useState("CAR_READY");
  const [customMessage, setCustomMessage] = useState("");

  async function loadLogs() {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs);
      setMode(data.mode);
    }
  }

  useEffect(() => {
    loadLogs();
    fetch("/api/customers")
      .then((r) => r.json())
      .then((d) => {
        setCustomers(d.customers || []);
        if (d.customers?.[0]) setCustomerId(d.customers[0].id);
      });
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId,
        channel,
        templateType,
        customMessage: customMessage.trim() || undefined,
      }),
    });
    if (res.ok) {
      setShowCompose(false);
      setCustomMessage("");
      loadLogs();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              SMS & WhatsApp Alerts
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Automated &ldquo;Your car is ready&rdquo;, estimate approvals, and service reminders.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCompose(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm"
            >
              <Send className="w-4 h-4" />
              Send Alert
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Channel / Type</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">
                      {log.customer.name}
                    </div>
                    <div className="text-xs font-mono text-slate-500">
                      {log.recipientPhone}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="font-bold text-slate-800">{log.channel}</div>
                    <div className="text-slate-500">{log.templateType}</div>
                    {log.jobCard && (
                      <Link
                        href={`/jobs/${log.jobCard.id}`}
                        className="text-blue-600 font-mono hover:underline"
                      >
                        {log.jobCard.jobNumber}
                      </Link>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 max-w-md">
                    {log.messageBody}
                    {log.errorMessage && (
                      <div className="text-rose-600 mt-1">{log.errorMessage}</div>
                    )}
                    <div className="mt-1.5">
                      <a
                        href={buildWhatsAppWebUrl(log.recipientPhone, log.messageBody)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open in WhatsApp
                      </a>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        log.status === "FAILED"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    <MessageSquare className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No notifications sent yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCompose && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Send Customer Alert</h3>
              <button onClick={() => setShowCompose(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSend} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer
                </label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Channel
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as "WHATSAPP" | "SMS")}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="SMS">SMS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Template
                  </label>
                  <select
                    value={templateType}
                    onChange={(e) => setTemplateType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="CAR_READY">Car Ready</option>
                    <option value="SERVICE_REMINDER">Service Reminder</option>
                    <option value="ESTIMATE_APPROVAL">Estimate Approval</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom Message (leave blank to use smart template)
                </label>
                <textarea
                  rows={3}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Optional custom message..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="px-4 py-2 text-sm bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                {(() => {
                  const selected = customers.find((c) => c.id === customerId);
                  const previewMsg =
                    customMessage.trim() ||
                    `Hi ${selected?.name.split(" ")[0] || "there"}, update from AutoCare Pro Service Center regarding your vehicle.`;
                  return selected ? (
                    <a
                      href={buildWhatsAppWebUrl(selected.phone, previewMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 text-sm font-semibold bg-green-50 text-green-800 border border-green-200 hover:bg-green-100 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open in WhatsApp
                    </a>
                  ) : null;
                })()}
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg"
                >
                  Send via API
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
