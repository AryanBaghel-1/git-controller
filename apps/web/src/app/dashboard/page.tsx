"use client";

import { motion } from "framer-motion";
import { Activity, ArrowUpRight, Clock, FolderGit2, GitBranch, GitCommit, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useRepositories } from "../../hooks/use-repositories";
import api from "../../lib/api";
import { timeAgo } from "../../lib/utils";
import { useAppStore } from "../../store/api";
import type { ActivityType } from "../../types/api";

const activityStatusColors: Record<ActivityType, string> = {
    commit: "bg-blue-500",
    push: "bg-emerald-500",
    pull: "bg-cyan-500",
    merge: "bg-violet-500",
    branch: "bg-amber-500",
    conflict: "bg-red-500",
    sync: "bg-teal-500",
};

const container = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.08 },
    },
};

const item = {
    hidden: { opacity: 0, y: 16 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: "easeOut" as const },
    },
};

export default function DashboardPage() {
    const { repositories, fetchRepositories } = useRepositories();
    const { activity } = useAppStore();
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncError, setSyncError] = useState<string | null>(null);
    const [lastSync, setLastSync] = useState<Date | null>(null);
    const [, setNowTick] = useState(Date.now());

    const handleSync = async () => {
        setIsSyncing(true);
        setSyncError(null);
        const now = new Date();
        try {
            const response = await api.post<{ message: string }>("/repos/scan");
            if (!response.success) {
                setSyncError(response.message ?? "Unable to sync repositories.");
                return;
            }

            await fetchRepositories();
            setLastSync(now);
            if (typeof window !== "undefined") {
                localStorage.setItem("lastSyncTime", now.toISOString());
            }

            useAppStore.getState().addActivity({
                id: "act-sync-" + Date.now(),
                type: "sync",
                repoName: "git-controller",
                description: "Successfully checked tracked repositories for updates",
                timestamp: new Date().toISOString(),
                author: "AryanBaghel-1",
            });
        } catch {
            setSyncError("Unable to sync repositories. Check that the backend is running.");
        } finally {
            setIsSyncing(false);
        }
    };

    useEffect(() => {
        // Tick every 30 seconds to automatically update displayed relative time
        const tickTimer = setInterval(() => {
            setNowTick(Date.now());
        }, 30000);

        return () => clearInterval(tickTimer);
    }, []);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const saved = localStorage.getItem("lastSyncTime");
            if (saved) {
                const parsed = new Date(saved);
                if (!isNaN(parsed.getTime())) {
                    setLastSync(parsed);
                } else {
                    const now = new Date();
                    setLastSync(now);
                    localStorage.setItem("lastSyncTime", now.toISOString());
                }
            } else {
                const now = new Date();
                setLastSync(now);
                localStorage.setItem("lastSyncTime", now.toISOString());
            }
        } else {
            setLastSync(new Date());
        }

        fetchRepositories();

        // Automatically check repos every 1 hour (3600000 ms)
        const ONE_HOUR = 60 * 60 * 1000;
        const interval = setInterval(() => {
            handleSync();
        }, ONE_HOUR);

        return () => clearInterval(interval);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Derive dynamic stats
    const totalRepos = repositories.length;
    const pendingCommits = repositories.reduce((sum, r) => sum + r.modifiedFiles, 0);
    const activeBranches = new Set(repositories.map(r => r.currentBranch)).size;

    const stats = [
        {
            label: "Total Repos",
            value: String(totalRepos),
            change: `${repositories.filter(r => r.status !== "clean").length} need attention`,
            icon: FolderGit2,
            color: "from-blue-500 to-cyan-400",
            shadow: "shadow-blue-500/20",
            textTint: "text-blue-400",
        },
        {
            label: "Pending Commits",
            value: String(pendingCommits),
            change: `${repositories.reduce((sum, r) => sum + r.stagedFiles, 0)} files staged`,
            icon: GitCommit,
            color: "from-amber-400 to-orange-500",
            shadow: "shadow-amber-500/20",
            textTint: "text-amber-400",
        },
        {
            label: "Active Branches",
            value: String(activeBranches),
            change: "Across all repositories",
            icon: GitBranch,
            color: "from-emerald-400 to-green-500",
            shadow: "shadow-emerald-500/20",
            textTint: "text-emerald-400",
        },
        {
            label: "Last Sync",
            value: lastSync ? timeAgo(lastSync.toISOString()) : "Just now",
            change: "Auto-syncs every 1h • Click to scan",
            icon: RefreshCw,
            color: "from-violet-400 to-purple-500",
            shadow: "shadow-violet-500/20",
            textTint: "text-violet-400",
            actionable: true,
        },
    ];

    return (
        <motion.div variants={container} initial="hidden" animate="show" className="mx-auto max-w-6xl space-y-8">
            {/* Header */}
            <motion.div variants={item} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold tracking-tight text-white">Dashboard</h1>
                    <p className="mt-1 text-sm text-zinc-500">Overview of your repositories and recent Git activity.</p>
                    {syncError && (
                        <p role="alert" className="mt-2 text-sm text-red-400">
                            {syncError}
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleSync}
                    disabled={isSyncing}
                    className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                    <RefreshCw size={15} className={isSyncing ? "animate-spin" : ""} />
                    {isSyncing ? "Syncing..." : "Sync Repos"}
                </button>
            </motion.div>

            {/* Stat Cards */}
            <motion.div variants={container} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(stat => {
                    const Icon = stat.icon;
                    return (
                        <motion.div
                            key={stat.label}
                            variants={item}
                            className={`group relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-5 transition-all duration-300 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/20 ${
                                stat.actionable ? "cursor-pointer" : ""
                            }`}
                            onClick={stat.actionable ? handleSync : undefined}
                        >
                            {/* Subtle gradient overlay on hover */}
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                            <div className="relative flex items-start justify-between">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                                        {stat.label}
                                    </p>
                                    <p className="mt-2 text-3xl font-bold tracking-tight text-white">{stat.value}</p>
                                    <p className={`mt-1 text-xs font-medium ${stat.textTint}`}>{stat.change}</p>
                                </div>

                                <div
                                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} shadow-lg ${stat.shadow}`}
                                >
                                    <Icon
                                        size={18}
                                        className={`text-white ${stat.actionable && isSyncing ? "animate-spin" : ""}`}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </motion.div>

            {/* Recent Activity */}
            <motion.div variants={item}>
                <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50">
                    {/* Section Header */}
                    <div className="flex items-center justify-between border-b border-zinc-800/60 px-6 py-4">
                        <div className="flex items-center gap-2.5">
                            <Activity size={16} className="text-zinc-500" />
                            <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
                        </div>
                        <a
                            href="/activity"
                            className="flex items-center gap-1 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                        >
                            View all
                            <ArrowUpRight size={12} />
                        </a>
                    </div>

                    {/* Activity List */}
                    <div className="divide-y divide-zinc-800/40">
                        {activity.slice(0, 5).map((entry, i) => (
                            <div
                                key={entry.id || i}
                                className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-zinc-800/20"
                            >
                                {/* Status dot */}
                                <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${
                                        activityStatusColors[entry.type] || "bg-zinc-500"
                                    }`}
                                />

                                {/* Info */}
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm text-zinc-300">
                                        <span className="font-medium text-white">{entry.repoName}</span>
                                        {" — "}
                                        {entry.description}
                                    </p>
                                </div>

                                {/* Time */}
                                <div className="flex shrink-0 items-center gap-1 text-xs text-zinc-600">
                                    <Clock size={12} />
                                    {timeAgo(entry.timestamp)}
                                </div>
                            </div>
                        ))}
                        {activity.length === 0 && (
                            <div className="p-8 text-center text-sm text-zinc-500">No recent activity.</div>
                        )}
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}
