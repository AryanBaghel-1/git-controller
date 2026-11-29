"use client";

import { motion } from "framer-motion";
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    Clock,
    ExternalLink,
    FileCode2,
    FileEdit,
    GitBranch,
    GitCommitHorizontal,
} from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import CommitDialog from "../../../components/repositories/commit-dialog";
import { useRepositories } from "../../../hooks/use-repositories";
import api from "../../../lib/api";
import { timeAgo, truncateHash } from "../../../lib/utils";
import { useAppStore } from "../../../store/api";
import type { Commit } from "../../../types/commits";
import type { Repository, RepoStatus } from "../../../types/repository";

const statusConfig: Record<RepoStatus, { label: string; bg: string; text: string }> = {
    clean: { label: "Clean", bg: "bg-emerald-500/10", text: "text-emerald-400" },
    modified: {
        label: "Modified",
        bg: "bg-amber-500/10",
        text: "text-amber-400",
    },
    conflict: { label: "Conflict", bg: "bg-red-500/10", text: "text-red-400" },
    untracked: {
        label: "Untracked",
        bg: "bg-violet-500/10",
        text: "text-violet-400",
    },
    syncing: { label: "Syncing", bg: "bg-blue-500/10", text: "text-blue-400" },
    error: { label: "Error", bg: "bg-red-500/10", text: "text-red-400" },
};

const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const item = {
    hidden: { opacity: 0, y: 12 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.35, ease: "easeOut" as const },
    },
};

export default function RepositoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { repositories, fetchRepositories } = useRepositories();
    const { commits, setCommits, addCommit, updateRepository, addActivity } = useAppStore();
    const [showCommitDialog, setShowCommitDialog] = useState(false);

    useEffect(() => {
        fetchRepositories();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        async function fetchCommits() {
            const response = await api.get<Commit[]>(`/repositories/${id}/commits`);

            if (response.success && response.data) {
                setCommits(response.data);
            }
        }

        fetchCommits();
    }, [id, setCommits]);

    const repo = repositories.find(r => r.id === id);
    const repoCommits = commits.filter(c => c.repoId === id);

    if (!repo) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <p className="text-sm text-zinc-500">Repository not found.</p>
                <Link href="/repositories" className="mt-3 text-sm text-blue-400 hover:text-blue-300">
                    ← Back to Repositories
                </Link>
            </div>
        );
    }

    const status = statusConfig[repo.status];

    return (
        <motion.div variants={container} initial="hidden" animate="show" className="mx-auto max-w-5xl space-y-6">
            {/* Back Link */}
            <motion.div variants={item}>
                <Link
                    href="/repositories"
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
                >
                    <ArrowLeft size={13} />
                    Back to Repositories
                </Link>
            </motion.div>

            {/* Header */}
            <motion.div
                variants={item}
                className="flex items-start justify-between rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6"
            >
                <div className="space-y-3">
                    <div>
                        <h1 className="text-xl font-bold text-white">{repo.name}</h1>
                        <p className="mt-0.5 text-xs text-zinc-600">{repo.path}</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 rounded-lg bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-400">
                            <GitBranch size={12} />
                            {repo.currentBranch}
                        </span>
                        <span className={`rounded-lg px-2.5 py-1 text-xs font-medium ${status.bg} ${status.text}`}>
                            {status.label}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {repo.status === "modified" && (
                        <button
                            onClick={() => setShowCommitDialog(true)}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
                        >
                            Commit
                        </button>
                    )}
                    {repo.remoteUrl && (
                        <a
                            href={repo.remoteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 rounded-xl bg-zinc-800/60 px-4 py-2 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
                        >
                            <ExternalLink size={14} />
                            Remote
                        </a>
                    )}
                </div>
            </motion.div>

            {/* Stats Grid */}
            <motion.div variants={container} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                    {
                        label: "Ahead",
                        value: repo.ahead,
                        icon: ArrowUp,
                        color: "text-emerald-400",
                    },
                    {
                        label: "Behind",
                        value: repo.behind,
                        icon: ArrowDown,
                        color: "text-amber-400",
                    },
                    {
                        label: "Modified",
                        value: repo.modifiedFiles,
                        icon: FileEdit,
                        color: "text-blue-400",
                    },
                    {
                        label: "Staged",
                        value: repo.stagedFiles,
                        icon: FileCode2,
                        color: "text-violet-400",
                    },
                ].map(stat => {
                    const Icon = stat.icon;
                    return (
                        <motion.div
                            key={stat.label}
                            variants={item}
                            className="rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4"
                        >
                            <div className="flex items-center gap-2">
                                <Icon size={14} className={stat.color} />
                                <span className="text-xs text-zinc-500">{stat.label}</span>
                            </div>
                            <p className="mt-1 text-2xl font-bold text-white">{stat.value}</p>
                        </motion.div>
                    );
                })}
            </motion.div>

            {/* Recent Commits */}
            <motion.div variants={item}>
                <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50">
                    <div className="flex items-center gap-2.5 border-b border-zinc-800/60 px-6 py-4">
                        <GitCommitHorizontal size={15} className="text-zinc-500" />
                        <h2 className="text-sm font-semibold text-white">Recent Commits</h2>
                        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-500">
                            {repoCommits.length}
                        </span>
                    </div>

                    <div className="divide-y divide-zinc-800/40">
                        {repoCommits.length > 0 ? (
                            repoCommits.map(commit => (
                                <div
                                    key={commit.hash}
                                    className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-zinc-800/20"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm text-zinc-300">{commit.message}</p>
                                        <div className="mt-1 flex items-center gap-2 text-xs text-zinc-600">
                                            <code className="text-zinc-500">{truncateHash(commit.hash)}</code>
                                            <span>{commit.author}</span>
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <div className="flex items-center gap-1 text-xs text-zinc-600">
                                            <Clock size={11} />
                                            {timeAgo(commit.date)}
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                                            <span className="text-emerald-400">+{commit.additions}</span>
                                            <span className="text-red-400">-{commit.deletions}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-8 text-center text-sm text-zinc-600">
                                No commits found for this repository.
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Commit Dialog */}
            {showCommitDialog && (
                <CommitDialog
                    repo={repo}
                    isOpen={showCommitDialog}
                    onClose={() => setShowCommitDialog(false)}
                    onCommit={async message => {
                        const response = await api.post<{
                            repository: Repository;
                            commit: Commit;
                        }>(`/repositories/${repo.id}/commit`, {
                            message,
                            stageAll: true,
                        });

                        if (!response.success || !response.data) {
                            return;
                        }

                        addCommit(response.data.commit);
                        updateRepository(repo.id, response.data.repository);

                        addActivity({
                            id: "act-" + Date.now(),
                            type: "commit",
                            repoName: repo.name,
                            description: `Committed: "${message}" on ${repo.currentBranch}`,
                            timestamp: new Date().toISOString(),
                            author: "Aryan",
                        });

                        setShowCommitDialog(false);
                    }}
                />
            )}
        </motion.div>
    );
}
