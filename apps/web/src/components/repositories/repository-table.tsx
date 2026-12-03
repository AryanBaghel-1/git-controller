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
        <>
            <div className="space-y-3 md:hidden">
                {repositories.map(repo => {
                    const badge = statusBadge[repo.status];
                    return (
                        <article key={repo.id} className="rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <Link
                                        href={`/repositories/${repo.id}`}
                                        className="block truncate text-sm font-medium text-white hover:text-blue-400"
                                    >
                                        {repo.name}
                                    </Link>
                                    <p className="mt-1 truncate text-xs text-zinc-600">{repo.path}</p>
                                </div>
                                <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-medium ${badge.cls}`}>
                                    {badge.label}
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400">
                                <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                                    <GitBranch size={12} className="shrink-0" />
                                    {repo.currentBranch}
                                </span>
                                <span className="flex items-center gap-2">
                                    <span className={repo.ahead > 0 ? "text-emerald-400" : "text-zinc-600"}>
                                        ↑ {repo.ahead}
                                    </span>
                                    <span className={repo.behind > 0 ? "text-amber-400" : "text-zinc-600"}>
                                        ↓ {repo.behind}
                                    </span>
                                </span>
                            </div>

                            <div className="mt-3 border-t border-zinc-800/60 pt-3">
                                <p className="truncate text-xs text-zinc-300">
                                    {repo.lastCommitMessage || "No commits yet"}
                                </p>
                                {repo.lastCommitHash && (
                                    <p className="mt-1 text-[11px] text-zinc-600">
                                        <code className="text-zinc-500">{truncateHash(repo.lastCommitHash)}</code>
                                        {" · "}
                                        {timeAgo(repo.lastCommitDate)}
                                    </p>
                                )}
                            </div>

                            <div className="mt-3 flex items-center justify-end gap-2">
                                {repo.status === "modified" && (
                                    <button
                                        onClick={() => onCommit?.(repo)}
                                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500"
                                    >
                                        Commit
                                    </button>
                                )}
                                <Link
                                    href={`/repositories/${repo.id}`}
                                    className="rounded-lg bg-zinc-800/60 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800"
                                >
                                    View
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </div>

            <div className="hidden overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900/50 md:block">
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
                                        <p className="mt-0.5 truncate text-xs text-zinc-600 max-w-[200px]">
                                            {repo.path}
                                        </p>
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
        </>
    );
}
