import { Bell, CircleUserRound, Search } from "lucide-react";

export default function Navbar() {
    return (
        <header className="sticky top-0 z-50 h-14 shrink-0 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-xl">
            <div className="flex h-full items-center justify-between px-3 sm:px-6">
                {/* Logo + Brand */}
                <div className="flex items-center gap-3.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-bold text-white shadow-lg shadow-blue-500/20">
                        R
                    </div>

                    <h1 className="text-base font-semibold tracking-tight text-white">RepoPilot</h1>

                    <span className="hidden rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-400 ring-1 ring-blue-500/20 sm:inline-flex">
                        BETA
                    </span>
                </div>

                {/* Center — Search */}
                <div className="hidden md:flex">
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                            type="text"
                            placeholder="Search repositories…"
                            className="h-8 w-64 rounded-lg border border-zinc-800 bg-zinc-900/60 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-all duration-200 focus:w-80 focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
                        />
                        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                            ⌘K
                        </kbd>
                    </div>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-1.5">
                    {/* Status Indicator */}
                    <div className="mr-2 hidden items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400 ring-1 ring-emerald-500/20 sm:flex">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </span>
                        Online
                    </div>

                    <button className="rounded-lg p-2 text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-200">
                        <Bell size={18} />
                    </button>

                    <button className="rounded-full p-1.5 text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-200">
                        <CircleUserRound size={20} />
                    </button>
                </div>
            </div>
        </header>
    );
}
