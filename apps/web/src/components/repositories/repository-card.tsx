"use client";

import { ArrowDown, ArrowUp, ExternalLink, FileEdit, GitBranch, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { timeAgo } from "../../lib/utils";
import type { Repository, RepoStatus } from "../../types/repository";

const statusConfig: Record<RepoStatus, { label: string; bg: string; text: string; dot: string }> = {
    clean: {
        label: "Clean",
        bg: "bg-emerald-500/10",
        text: "text-emerald-400",
        dot: "bg-emerald-500",
    },
    modified: {
        label: "Modified",
        bg: "bg-amber-500/10",
        text: "text-amber-400",
        dot: "bg-amber-500",
    },
    conflict: {
        label: "Conflict",
        bg: "bg-red-500/10",
        text: "text-red-400",
        dot: "bg-red-500",
    },
    untracked: {
        label: "Untracked",
        bg: "bg-violet-500/10",
        text: "text-violet-400",
        dot: "bg-violet-500",
    },
    syncing: {
        label: "Syncing",
        bg: "bg-blue-500/10",
        text: "text-blue-400",
        dot: "bg-blue-500",
    },
    error: {
        label: "Error",
        bg: "bg-red-500/10",
        text: "text-red-400",
        dot: "bg-red-500",
    },
};

interface RepositoryCardProps {
    repo: Repository;
    onCommit?: (repo: Repository) => void;
}

export default function RepositoryCard({ repo, onCommit }: RepositoryCardProps) {
    const status = statusConfig[repo.status];

    return (
        <div className="group relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-5 transition-all duration-300 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/20">
            {/* Hover gradient overlay */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div className="relative space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                        <Link
                            href={`/repositories/${repo.id}`}
                            className="text-sm font-semibold text-white transition-colors hover:text-blue-400"
                        >
                            {repo.name}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-zinc-600">{repo.path}</p>
                    </div>

                    <button className="rounded-lg p-1 text-zinc-600 transition-colors hover:bg-zinc-800 hover:text-zinc-400">
                        <MoreHorizontal size={16} />
                    </button>
                </div>

                {/* Branch + Status */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-lg bg-zinc-800/60 px-2 py-1 text-xs text-zinc-400">
                        <GitBranch size={12} />
                        <span className="max-w-[120px] truncate">{repo.currentBranch}</span>
                    </div>

                    <div
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium ${status.bg} ${status.text}`}
                    >
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                    </div>
                </div>

                {/* Stats Row */}
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                    {repo.ahead > 0 && (
                        <span className="flex items-center gap-1 text-emerald-400">
                            <ArrowUp size={12} />
                            {repo.ahead}
                        </span>
                    )}
                    {repo.behind > 0 && (
                        <span className="flex items-center gap-1 text-amber-400">
                            <ArrowDown size={12} />
                            {repo.behind}
                        </span>
                    )}
                    {repo.modifiedFiles > 0 && (
                        <span className="flex items-center gap-1 text-zinc-400">
                            <FileEdit size={12} />
                            {repo.modifiedFiles} files
                        </span>
                    )}
                </div>

                {/* Last commit */}
                <p className="truncate text-xs text-zinc-500">
                    <span className="text-zinc-400">{repo.lastCommitMessage}</span>
                    {" · "}
                    {timeAgo(repo.lastCommitDate)}
                </p>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                    {repo.status === "modified" && (
                        <button
                            onClick={() => onCommit?.(repo)}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500"
                        >
                            Commit
                        </button>
                    )}
                    {repo.remoteUrl && (
                        <a
                            href={repo.remoteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 rounded-lg bg-zinc-800/60 px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
                        >
                            <ExternalLink size={12} />
                            Remote
                        </a>
                    )}
                    <Link
                        href={`/repositories/${repo.id}`}
                        className="ml-auto text-xs text-blue-400 transition-colors hover:text-blue-300"
                    >
                        Details →
                    </Link>
                </div>
            </div>
        </div>
    );
}
