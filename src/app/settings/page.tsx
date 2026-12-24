"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CheckCircle2, Save, Settings } from "lucide-react";

interface WorkshopSettings {
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  currencySymbol: string;
  currencyCode: string;
  defaultTaxRate: number;
  laborHourlyRate: number;
  autoNotifyReady: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<WorkshopSettings | null>(null);
  const [bays, setBays] = useState<Array<{ id: string; name: string; type: string }>>([]);
  const [staff, setStaff] = useState<
    Array<{ id: string; name: string; email: string; role: string; specialty: string | null }>
  >([]);
  const [notifInfo, setNotifInfo] = useState({
    mode: "demo",
    hasTwilio: false,
    hasMetaWhatsapp: false,
  });
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        setSettings(d.settings);
        setBays(d.bays || []);
        setStaff(d.staff || []);
        setNotifInfo({
          mode: d.notificationMode,
          hasTwilio: d.hasTwilio,
          hasMetaWhatsapp: d.hasMetaWhatsapp,
        });
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setError("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Only Admins can update workshop settings.");
      return;
    }
    setSettings(data.settings);
    setToast("Workshop settings saved!");
    setTimeout(() => setToast(""), 3500);
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" />
            Workshop Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure shop branding, labor rates, tax, and SMS/WhatsApp integration.
          </p>
        </div>

        {toast && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}

        {settings && (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Name
                </label>
                <input
                  value={settings.shopName}
                  onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Phone
                </label>
                <input
                  value={settings.shopPhone}
                  onChange={(e) => setSettings({ ...settings, shopPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Address
                </label>
                <input
                  value={settings.shopAddress}
                  onChange={(e) => setSettings({ ...settings, shopAddress: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Currency Symbol
                </label>
                <input
                  value={settings.currencySymbol}
                  onChange={(e) =>
                    setSettings({ ...settings, currencySymbol: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={settings.defaultTaxRate}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultTaxRate: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Labor Rate / Hour
                </label>
                <input
                  type="number"
                  step="1"
                  value={settings.laborHourlyRate}
                  onChange={(e) =>
                    setSettings({ ...settings, laborHourlyRate: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={settings.autoNotifyReady}
                    onChange={(e) =>
                      setSettings({ ...settings, autoNotifyReady: e.target.checked })
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Auto-send SMS/WhatsApp when Job Card is marked READY
                </label>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
              >
                <Save className="w-4 h-4" />
                Save Settings
              </button>
            </div>
          </form>
        )}

        {/* Messaging Provider Status */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-2">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            SMS & WhatsApp Gateway Configuration (.env)
          </h2>
          <p className="text-xs text-slate-600">
            Active Mode: <strong className="uppercase">{notifInfo.mode}</strong> • Twilio
            Configured: <strong>{notifInfo.hasTwilio ? "Yes" : "No"}</strong> • Meta
            WhatsApp Cloud API: <strong>{notifInfo.hasMetaWhatsapp ? "Yes" : "No"}</strong>
          </p>
          <p className="text-xs text-slate-500">
            To enable live SMS/WhatsApp sending, set <code>NOTIFICATION_MODE=&quot;live&quot;</code>{" "}
            and add your Twilio or Meta Cloud API keys in <code>.env</code>.
          </p>
        </div>

        {/* Staff & Bays */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Workshop Staff ({staff.length})
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {staff.map((s) => (
                <div key={s.id} className="py-2.5 flex justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <div className="text-slate-500">{s.email}</div>
                  </div>
                  <span className="px-2 py-0.5 h-fit rounded bg-slate-100 font-bold text-slate-700">
                    {s.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Service Bays ({bays.length})
            </h2>
            <div className="divide-y divide-slate-100 text-xs">
              {bays.map((b) => (
                <div key={b.id} className="py-2.5 flex justify-between">
                  <span className="font-semibold text-slate-900">{b.name}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                    {b.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
