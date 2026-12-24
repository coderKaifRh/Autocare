"use client";

import React, { Suspense, createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wrench,
  Package,
  Users,
  MessageSquare,
  Settings,
  LogOut,
  Car,
  Menu,
  X,
} from "lucide-react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "ADVISOR" | "MECHANIC" | string;
  specialty?: string | null;
}

const UserContext = createContext<AuthUser | null>(null);

export function useCurrentUser() {
  return useContext(UserContext);
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["ADMIN", "ADVISOR", "MECHANIC"] },
  { href: "/jobs", label: "Job Cards", icon: Wrench, roles: ["ADMIN", "ADVISOR", "MECHANIC"] },
  { href: "/inventory", label: "Parts Inventory", icon: Package, roles: ["ADMIN", "ADVISOR", "MECHANIC"] },
  { href: "/customers", label: "Customers & Vehicles", icon: Users, roles: ["ADMIN", "ADVISOR"] },
  { href: "/notifications", label: "SMS & WhatsApp", icon: MessageSquare, roles: ["ADMIN", "ADVISOR"] },
  { href: "/settings", label: "Workshop Settings", icon: Settings, roles: ["ADMIN"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading AutoCare Pro...
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthenticated");
        return res.json();
      })
      .then((data) => {
        const currentUser = data.user as AuthUser;
        // Redirect if user visits a route outside their role's navigation scope
        const matchedNav = NAV_ITEMS.find((item) =>
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
        );
        if (matchedNav && !matchedNav.roles.includes(currentUser.role)) {
          router.replace("/");
          return;
        }
        setUser(currentUser);
        setLoading(false);
      })
      .catch(() => {
        router.replace("/login");
      });
  }, [pathname, router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Car className="w-8 h-8 text-blue-600 animate-pulse" />
          <p className="text-sm font-medium">Loading AutoCare Pro...</p>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) => !user || item.roles.includes(user.role)
  );

  return (
    <UserContext.Provider value={user}>
      <div className="min-h-screen flex bg-slate-50">
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden no-print"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
                <Car className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight text-white">
                  AutoCare Pro
                </div>
                <div className="text-[11px] text-slate-400">
                  Service Center OS
                </div>
              </div>
            </Link>
            <button
              className="lg:hidden text-slate-400 hover:text-white"
              onClick={() => setMobileOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {user && (
            <div className="p-3 border-t border-slate-800">
              <div className="px-3 py-2 rounded-lg bg-slate-800/70 mb-2">
                <div className="text-xs font-semibold text-white truncate">
                  {user.name}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center justify-between mt-0.5">
                  <span>{user.role}</span>
                  {user.specialty && (
                    <span className="truncate max-w-[110px]">{user.specialty}</span>
                  )}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="no-print h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                onClick={() => setMobileOpen(true)}
                className="p-2 -ml-2 text-slate-600 hover:text-slate-900"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-semibold text-sm text-slate-900">
                AutoCare Pro
              </span>
            </div>
            <div className="hidden lg:block text-xs text-slate-500 font-medium">
              Service Center Operations
            </div>
            {user && (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-xs text-slate-600">
                  <strong className="text-slate-900">{user.name}</strong> ({user.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </header>

          <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </UserContext.Provider>
  );
}
