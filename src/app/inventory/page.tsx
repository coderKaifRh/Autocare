"use client";

import React, { useEffect, useState } from "react";
import { AppShell, useCurrentUser } from "@/components/AppShell";
import { AlertTriangle, Package, Plus, Search, X } from "lucide-react";

interface Part {
  id: string;
  sku: string;
  name: string;
  category: string;
  brand: string | null;
  quantityInStock: number;
  minStockLevel: number;
  costPrice: number;
  sellPrice: number;
  locationBin: string | null;
  supplierName: string | null;
}

export default function InventoryPage() {
  return (
    <AppShell>
      <InventoryContent />
    </AppShell>
  );
}

function InventoryContent() {
  const user = useCurrentUser();
  const isMechanic = user?.role === "MECHANIC";
  const [parts, setParts] = useState<Part[]>([]);
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState("");

  // Form
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Filters");
  const [brand, setBrand] = useState("");
  const [quantityInStock, setQuantityInStock] = useState("10");
  const [minStockLevel, setMinStockLevel] = useState("5");
  const [costPrice, setCostPrice] = useState("10");
  const [sellPrice, setSellPrice] = useState("25");
  const [locationBin, setLocationBin] = useState("");

  async function loadParts(q = search, low = lowOnly) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (low) params.set("lowOnly", "true");
    const res = await fetch(`/api/parts?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setParts(data.parts);
    }
  }

  useEffect(() => {
    const initialLow =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("lowOnly") === "true";
    setLowOnly(initialLow);
    loadParts("", initialLow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function restock(partId: string, delta: number) {
    const res = await fetch(`/api/parts/${partId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restockDelta: delta }),
    });
    if (res.ok) loadParts();
  }

  async function handleAddPart(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/parts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku,
        name,
        category,
        brand,
        quantityInStock: Number(quantityInStock),
        minStockLevel: Number(minStockLevel),
        costPrice: Number(costPrice),
        sellPrice: Number(sellPrice),
        locationBin,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add part");
      return;
    }
    setShowAdd(false);
    setSku("");
    setName("");
    loadParts();
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Parts Inventory
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Stock levels auto-deduct when added to job cards. Low-stock items trigger alerts.
            </p>
          </div>
          {!isMechanic && (
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add New Part
            </button>
          )}
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadParts(e.target.value, lowOnly);
              }}
              placeholder="Search SKU, part name, brand, or category..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            onClick={() => {
              const next = !lowOnly;
              setLowOnly(next);
              loadParts(search, next);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
              lowOnly
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            {lowOnly ? "Showing Low Stock Only" : "Filter Low Stock"}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Part Name</th>
                <th className="py-3 px-4">Category / Bin</th>
                {!isMechanic && <th className="py-3 px-4 text-right">Cost</th>}
                <th className="py-3 px-4 text-right">Sell Price</th>
                <th className="py-3 px-4 text-center">In Stock</th>
                {!isMechanic && <th className="py-3 px-4 text-right">Quick Restock</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {parts.map((part) => {
                const isLow = part.quantityInStock <= part.minStockLevel;
                return (
                  <tr key={part.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-700">
                      {part.sku}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{part.name}</div>
                      {part.brand && (
                        <div className="text-xs text-slate-500">{part.brand}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{part.category}</div>
                      {part.locationBin && (
                        <div className="font-mono text-slate-400">
                          Bin {part.locationBin}
                        </div>
                      )}
                    </td>
                    {!isMechanic && (
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        ${part.costPrice.toFixed(2)}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      ${part.sellPrice.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isLow
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {part.quantityInStock} (min {part.minStockLevel})
                      </span>
                    </td>
                    {!isMechanic && (
                      <td className="py-3.5 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => restock(part.id, 5)}
                          className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700"
                        >
                          +5
                        </button>
                        <button
                          onClick={() => restock(part.id, 10)}
                          className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700"
                        >
                          +10
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {parts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    <Package className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No parts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add Inventory Part</h3>
              <button onClick={() => setShowAdd(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAddPart} className="p-6 space-y-3.5">
              {error && (
                <div className="p-2.5 rounded bg-rose-50 text-rose-700 text-xs">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU
                  </label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="FLT-102"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Part Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cabin Air Filter"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand
                  </label>
                  <input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Bosch"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bin Location
                  </label>
                  <input
                    value={locationBin}
                    onChange={(e) => setLocationBin(e.target.value)}
                    placeholder="A-04"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    value={quantityInStock}
                    onChange={(e) => setQuantityInStock(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Min
                  </label>
                  <input
                    type="number"
                    value={minStockLevel}
                    onChange={(e) => setMinStockLevel(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Cost $
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sell $
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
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
                  Save Part
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
