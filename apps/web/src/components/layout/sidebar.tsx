"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GitBranch,
  GitCommitHorizontal,
  Network,
  Activity,
  Plug,
  Settings,
  ChevronRight,
  Zap,
} from "lucide-react";

const mainItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Repositories",
    href: "/repositories",
    icon: GitBranch,
  },
  {
    name: "Commits",
    href: "/commits",
    icon: GitCommitHorizontal,
  },
  {
    name: "Branches",
    href: "/branches",
    icon: Network,
  },
];

const toolItems = [
  {
    name: "Activity",
    href: "/activity",
    icon: Activity,
  },
  {
    name: "Integrations",
    href: "/integrations",
    icon: Plug,
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const renderNavItem = (
    item: { name: string; href: string; icon: React.ComponentType<{ size?: number; className?: string }> },
    currentPath: string
  ) => {
    const Icon = item.icon;
    const isActive =
      currentPath === item.href || currentPath.startsWith(item.href + "/");

    return (
      <Link
        key={item.name}
        href={item.href}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
          isActive
            ? "bg-blue-500/10 text-blue-400"
            : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
        }`}
      >
        {isActive && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
        )}

        <Icon
          size={18}
          className={`shrink-0 transition-transform duration-200 ${
            isActive
              ? "text-blue-400"
              : "text-zinc-500 group-hover:text-zinc-300"
          } group-hover:translate-x-0.5`}
        />

        <span className="transition-transform duration-200 group-hover:translate-x-0.5">
          {item.name}
        </span>

        {isActive && (
          <ChevronRight size={14} className="ml-auto text-blue-400/60" />
        )}
      </Link>
    );
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-800/60 bg-zinc-950/80 backdrop-blur-xl">
      <nav className="flex-1 overflow-y-auto p-3 pt-4">
        {/* Main section */}
        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
          Main
        </p>
        <div className="space-y-1.5">
          {mainItems.map((item) => renderNavItem(item, pathname))}
        </div>

        {/* Tools section */}
        <p className="mb-3 mt-6 px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
          Tools
        </p>
        <div className="space-y-1.5">
          {toolItems.map((item) => renderNavItem(item, pathname))}
        </div>
      </nav>

      {/* Bottom Section */}
      <div className="border-t border-zinc-800/60 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-zinc-800/30 px-3 py-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-bold text-white shadow-lg shadow-blue-500/20">
            <Zap size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-zinc-300">
              RepoPilot
            </p>
            <p className="text-[10px] text-zinc-500">v0.1.0 — dev</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
