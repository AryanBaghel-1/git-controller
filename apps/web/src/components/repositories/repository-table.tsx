"use client";

import { ArrowDown, ArrowUp, GitBranch } from "lucide-react";
import Link from "next/link";
import { timeAgo, truncateHash } from "../../lib/utils";
import type { Repository, RepoStatus } from "../../types/repository";

const statusBadge: Record<RepoStatus, { label: string; cls: string }> = {
    clean: { label: "Clean", cls: "bg-emerald-500/10 text-emerald-400" },
    modified: { label: "Modified", cls: "bg-amber-500/10 text-amber-400" },
    conflict: { label: "Conflict", cls: "bg-red-500/10 text-red-400" },
    untracked: { label: "Untracked", cls: "bg-violet-500/10 text-violet-400" },
    syncing: { label: "Syncing", cls: "bg-blue-500/10 text-blue-400" },
    error: { label: "Error", cls: "bg-red-500/10 text-red-400" },
};

interface RepositoryTableProps {
    repositories: Repository[];
    onCommit?: (repo: Repository) => void;
}

export default function RepositoryTable({ repositories, onCommit }: RepositoryTableProps) {
    if (repositories.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 py-16">
                <p className="text-sm text-zinc-500">No repositories to display.</p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/50">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-zinc-800/60 text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                        <th className="px-5 py-3">Repository</th>
                        <th className="px-5 py-3">Branch</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-center">↑ / ↓</th>
                        <th className="px-5 py-3">Last Commit</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/40">
                    {repositories.map(repo => {
                        const badge = statusBadge[repo.status];
                        return (
                            <tr key={repo.id} className="transition-colors hover:bg-zinc-800/20">
                                {/* Name */}
                                <td className="px-5 py-3.5">
                                    <Link
                                        href={`/repositories/${repo.id}`}
                                        className="font-medium text-white hover:text-blue-400"
                                    >
                                        {repo.name}
                                    </Link>
                                    <p className="mt-0.5 truncate text-xs text-zinc-600 max-w-[200px]">{repo.path}</p>
                                </td>

                                {/* Branch */}
                                <td className="px-5 py-3.5">
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-800/60 px-2 py-0.5 text-xs text-zinc-400">
                                        <GitBranch size={11} />
                                        {repo.currentBranch}
                                    </span>
                                </td>

                                {/* Status */}
                                <td className="px-5 py-3.5">
                                    <span
                                        className={`inline-block rounded-lg px-2 py-0.5 text-xs font-medium ${badge.cls}`}
                                    >
                                        {badge.label}
                                    </span>
                                </td>

                                {/* Ahead / Behind */}
                                <td className="px-5 py-3.5 text-center">
                                    <div className="flex items-center justify-center gap-2 text-xs">
                                        <span
                                            className={`flex items-center gap-0.5 ${repo.ahead > 0 ? "text-emerald-400" : "text-zinc-600"}`}
                                        >
                                            <ArrowUp size={11} />
                                            {repo.ahead}
                                        </span>
                                        <span
                                            className={`flex items-center gap-0.5 ${repo.behind > 0 ? "text-amber-400" : "text-zinc-600"}`}
                                        >
                                            <ArrowDown size={11} />
                                            {repo.behind}
                                        </span>
                                    </div>
                                </td>

                                {/* Last Commit */}
                                <td className="px-5 py-3.5">
                                    <p className="max-w-[220px] truncate text-xs text-zinc-400">
                                        {repo.lastCommitMessage}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-zinc-600">
                                        <code className="text-zinc-500">{truncateHash(repo.lastCommitHash)}</code>
                                        {" · "}
                                        {timeAgo(repo.lastCommitDate)}
                                    </p>
                                </td>

                                {/* Actions */}
                                <td className="px-5 py-3.5 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {repo.status === "modified" && (
                                            <button
                                                onClick={() => onCommit?.(repo)}
                                                className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-500"
                                            >
                                                Commit
                                            </button>
                                        )}
                                        <Link
                                            href={`/repositories/${repo.id}`}
                                            className="rounded-lg bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
                                        >
                                            View
                                        </Link>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
