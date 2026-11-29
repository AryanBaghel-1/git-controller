"use client";

import { motion } from "framer-motion";
import { Clock, FileCode2, GitBranch, GitCommitHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../../lib/api";
import { timeAgo } from "../../lib/utils";
import type { Commit } from "../../types/commits";
import type { Repository } from "../../types/repository";

const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
    hidden: { opacity: 0, y: 12 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.3, ease: "easeOut" as const },
    },
};

export default function CommitsPage() {
    const [latestCommits, setLatestCommits] = useState<Commit[]>([]);
    const [pushedCommits, setPushedCommits] = useState<Commit[]>([]);
    const [sessionCommits, setSessionCommits] = useState<Commit[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        async function loadCommits() {
            const repositoryResponse = await api.get<Repository[]>("/repos");

            if (!repositoryResponse.success || !repositoryResponse.data) {
                if (isActive) {
                    setError(repositoryResponse.message ?? "Unable to load repositories.");
                    setIsLoading(false);
                }
                return;
            }

            const [latestResponses, graphResponses, sessionResponse] = await Promise.all([
                Promise.all(
                    repositoryResponse.data.map(repository =>
                        api.get<Commit[]>(`/repositories/${repository.id}/commits?limit=1&pushed_only=true`),
                    ),
                ),
                Promise.all(
                    repositoryResponse.data.map(repository =>
                        api.get<Commit[]>(
                            `/repositories/${repository.id}/commits?pushed_only=true&all_branches=true&all_commits=true`,
                        ),
                    ),
                ),
                api.get<Commit[]>("/repositories/session-commits?pushed_only=true"),
            ]);

            if (!isActive) return;

            const latest = latestResponses.flatMap(response =>
                response.success && response.data ? response.data : [],
            );
            const graphCommits = graphResponses.flatMap(response =>
                response.success && response.data ? response.data : [],
            );
            latest.sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
            graphCommits.sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
            setLatestCommits(latest);
            setPushedCommits(graphCommits);
            setSessionCommits(sessionResponse.success && sessionResponse.data ? sessionResponse.data : []);

            if (
                latestResponses.some(response => !response.success) ||
                graphResponses.some(response => !response.success) ||
                !sessionResponse.success
            ) {
                setError("Some commit data could not be loaded. Check that the backend is running and up to date.");
            }
            setIsLoading(false);
        }

        void loadCommits();
        return () => {
            isActive = false;
        };
    }, []);

    const branchGroups = new Map<string, { repoName: string; branch: string; commits: Commit[] }>();
    for (const commit of pushedCommits) {
        const key = `${commit.repoId}:${commit.branch}`;
        const group = branchGroups.get(key);
        if (group) {
            group.commits.push(commit);
        } else {
            branchGroups.set(key, {
                repoName: commit.repoName,
                branch: commit.branch,
                commits: [commit],
            });
        }
    }
    const sortedBranchGroups = [...branchGroups.entries()].sort(
        ([, left], [, right]) => left.repoName.localeCompare(right.repoName) || left.branch.localeCompare(right.branch),
    );

    return (
        <motion.div variants={container} initial="hidden" animate="show" className="mx-auto max-w-5xl space-y-6">
            <motion.div variants={item}>
                <h1 className="text-2xl font-bold tracking-tight text-white">Commits</h1>
                <p className="mt-1 text-sm text-zinc-500">
                    Commits that have been pushed to each repository's upstream.
                </p>
            </motion.div>

            {error && (
                <p
                    role="alert"
                    className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-300"
                >
                    {error}
                </p>
            )}

            <motion.section variants={item} className="space-y-3">
                <h2 className="text-sm font-semibold text-zinc-300">Latest pushed commits</h2>
                {latestCommits.map(commit => (
                    <div key={commit.hash} className="rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">{commit.message}</p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                                    <span className="font-medium text-blue-400">{commit.repoName}</span>
                                    <span className="text-orange-300">{commit.author}</span>
                                    <span className="text-red-500">{commit.branch}</span>
                                </div>
                            </div>
                            <span className="flex shrink-0 items-center gap-1 text-xs text-zinc-600">
                                <Clock size={11} />
                                {timeAgo(commit.date)}
                            </span>
                        </div>
                    </div>
                ))}
                {!isLoading && latestCommits.length === 0 && (
                    <p className="rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-6 text-center text-sm text-zinc-500">
                        No pushed commits found in the registered repositories.
                    </p>
                )}
            </motion.section>

            <motion.section variants={item} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-sm font-semibold text-zinc-300">Pushed commit graph</h2>
                    {!isLoading && pushedCommits.length > 0 && (
                        <span className="text-xs text-zinc-500">
                            {new Set(pushedCommits.map(commit => commit.hash)).size} commits across {branchGroups.size}{" "}
                            branches
                        </span>
                    )}
                </div>
                {isLoading && <p className="text-sm text-zinc-500">Loading pushed history...</p>}
                {!isLoading && sortedBranchGroups.length === 0 && (
                    <p className="rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-6 text-center text-sm text-zinc-500">
                        No pushed commit history is available for the registered repositories.
                    </p>
                )}
                {sortedBranchGroups.length > 0 && (
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                        {sortedBranchGroups.map(([key, group]) => (
                            <div key={key} className="rounded-xl border border-zinc-800/60 bg-zinc-900/40 p-4">
                                <div className="flex min-w-0 items-center gap-2.5 border-b border-zinc-800/60 pb-3">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-300">
                                        <GitBranch size={13} />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-amber-300">{group.branch}</p>
                                        <p className="truncate text-xs text-cyan-300">
                                            {group.repoName} · {group.commits.length} commits
                                        </p>
                                    </div>
                                </div>
                                <div className="relative mt-4 space-y-3 pl-5">
                                    <div className="absolute bottom-1 left-[5px] top-1 w-px bg-cyan-500/30" />
                                    {group.commits.map(commit => (
                                        <div key={commit.hash} className="relative min-w-0">
                                            <span className="absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full border border-cyan-300 bg-zinc-950" />
                                            <p className="line-clamp-2 text-xs font-medium text-zinc-200">
                                                {commit.message}
                                            </p>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px]">
                                                <span className="text-orange-300">{commit.author}</span>
                                                <span className="text-zinc-600">{timeAgo(commit.date)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </motion.section>

            <motion.section variants={item} className="space-y-3">
                <h2 className="text-sm font-semibold text-zinc-300">Pushed this session</h2>
                {isLoading && <p className="text-sm text-zinc-500">Loading commit history...</p>}
                {!isLoading && sessionCommits.length === 0 && (
                    <p className="rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-6 text-center text-sm text-zinc-500">
                        No commits have been pushed during this app session.
                    </p>
                )}
                {sessionCommits.length > 0 && (
                    <div className="relative space-y-3">
                        <div className="absolute bottom-0 left-[19px] top-0 w-px bg-zinc-800/60" />
                        {sessionCommits.map(commit => (
                            <motion.div key={commit.hash} variants={item} className="group relative flex gap-4 pl-1">
                                <div className="relative z-10 mt-3 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-zinc-800 bg-zinc-900 transition-colors group-hover:border-blue-500/50">
                                    <span className="h-2 w-2 rounded-full bg-zinc-600 transition-colors group-hover:bg-blue-400" />
                                </div>
                                <div className="flex-1 rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4 transition-all duration-200 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/10">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-white">{commit.message}</p>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                                                <span className="font-medium text-emerald-300">{commit.author}</span>
                                                <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-cyan-300">
                                                    {commit.repoName}
                                                </span>
                                                <span className="flex items-center gap-1 text-amber-300">
                                                    <GitCommitHorizontal size={11} />
                                                    {commit.branch}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <div className="flex items-center gap-1 text-xs text-zinc-600">
                                                <Clock size={11} />
                                                {timeAgo(commit.date)}
                                            </div>
                                            <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                                                <FileCode2 size={11} className="text-zinc-600" />
                                                <span className="text-emerald-400">+{commit.additions}</span>
                                                <span className="text-red-400">-{commit.deletions}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </motion.section>
        </motion.div>
    );
}
