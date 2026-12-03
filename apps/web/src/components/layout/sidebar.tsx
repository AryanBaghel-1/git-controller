"use client";

import {
    Activity,
    ChevronRight,
    GitBranch,
    GitCommitHorizontal,
    LayoutDashboard,
    Network,
    Plug,
    Settings,
    Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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
        currentPath: string,
    ) => {
        const Icon = item.icon;
        const isActive = currentPath === item.href || currentPath.startsWith(item.href + "/");

        return (
            <Link
                key={item.name}
                href={item.href}
                className={`group relative flex min-w-[4.25rem] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-all duration-200 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm ${
                    isActive ? "bg-blue-500/10 text-blue-400" : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                }`}
            >
                {isActive && (
                    <span className="absolute left-1/2 top-0 h-[2px] w-5 -translate-x-1/2 rounded-b-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] md:left-0 md:top-1/2 md:h-5 md:w-[3px] md:-translate-x-0 md:-translate-y-1/2 md:rounded-r-full" />
                )}

                <Icon
                    size={17}
                    className={`shrink-0 transition-transform duration-200 ${
                        isActive ? "text-blue-400" : "text-zinc-500 group-hover:text-zinc-300"
                    } group-hover:translate-x-0.5`}
                />

                <span className="max-w-full truncate transition-transform duration-200 group-hover:translate-x-0.5 md:max-w-none">
                    {item.name}
                </span>

                {isActive && <ChevronRight size={14} className="ml-auto hidden text-blue-400/60 md:block" />}
            </Link>
        );
    };

    return (
        <aside className="flex h-16 w-full shrink-0 border-t border-zinc-800/60 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:h-auto md:w-60 md:flex-col md:border-r md:border-t-0 md:bg-zinc-950/80">
            <nav className="flex min-w-0 flex-1 items-stretch overflow-x-auto px-1 md:block md:overflow-y-auto md:p-3 md:pt-4">
                {/* Main section */}
                <p className="mb-3 hidden px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-500 md:block">
                    Main
                </p>
                <div className="flex min-w-max items-stretch gap-1 md:block md:space-y-1.5">
                    {mainItems.map(item => renderNavItem(item, pathname))}
                </div>

                {/* Tools section */}
                <p className="mb-3 mt-6 hidden px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-500 md:block">
                    Tools
                </p>
                <div className="flex min-w-max items-stretch gap-1 md:block md:space-y-1.5">
                    {toolItems.map(item => renderNavItem(item, pathname))}
                </div>
            </nav>

            {/* Bottom Section */}
            <div className="hidden border-t border-zinc-800/60 p-3 md:block">
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-800/30 px-3 py-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-bold text-white shadow-lg shadow-blue-500/20">
                        <Zap size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-zinc-300">RepoPilot</p>
                        <p className="text-[10px] text-zinc-500">v0.1.0 — dev</p>
                    </div>
                </div>
            </div>
        </aside>
    );
}
