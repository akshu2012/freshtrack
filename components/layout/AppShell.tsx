"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ScanLine,
  Brain,
  ShoppingCart,
  Clock3,
  ChartNoAxesCombined,
  Bell,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/products", label: "My Products", icon: Package },
  { href: "/scan", label: "Scan Product", icon: ScanLine },
  { href: "/assistant", label: "AI Assistant", icon: Brain },
  { href: "/shopping", label: "Shopping List", icon: ShoppingCart },
  { href: "/expiry", label: "Expiry Tracker", icon: Clock3 },
  { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: { id: string; email: string | null; name: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function signOut() {
    const supabase = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
      { auth: { persistSession: true, autoRefreshToken: true } }
    );
    await supabase.auth.signOut();
    window.location.href = new URL("/login", window.location.origin).toString();
  }

  const initials = (user.name ?? user.email ?? "FT")
    .split("@")[0]
    .slice(0, 2)
    .toUpperCase();

  const sidebar = (
    <>
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark" aria-hidden="true">
          <Leaf size={22} />
        </div>
        <div>
          <strong>freshtrack<span>.</span></strong>
          <small>SMART INVENTORY</small>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Main">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
              {active && <ChevronRight size={16} className="sidebar-chevron" aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{initials}</div>
          <div className="sidebar-user-text">
            <strong>{user.name ?? user.email ?? "My account"}</strong>
            <small>{user.email ?? "Signed in"}</small>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={signOut}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar${open ? " is-open" : ""}`}>
        {sidebar}
      </aside>

      {open && (
        <div className="overlay" onClick={() => setOpen(false)} aria-hidden="true" />
      )}

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu-button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="topbar-crumb">
            <span>Workspace</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{pathname.split("/")[1] ?? "dashboard"}</strong>
          </div>

          <div className="topbar-actions">
            <Link href="/notifications" className="icon-button" aria-label="Notifications">
              <Bell size={20} />
            </Link>
            <div className="avatar" aria-hidden="true">{initials}</div>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
