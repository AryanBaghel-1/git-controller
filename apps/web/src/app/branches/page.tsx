"use client";

import { useEffect } from "react";
import {
  GitBranch as BranchIcon,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "../../store/api";
import { timeAgo, truncateHash } from "../../lib/utils";
import type { Branch } from "../../types/repository";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" as const },
  },
};

export default function BranchesPage() {
  const { repositories, initialize } = useAppStore();

  useEffect(() => {
    if (repositories.length === 0) initialize();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Derive branches from repositories
  const branches: Branch[] = repositories.map((repo) => ({
    name: repo.currentBranch,
    isActive: true,
    lastCommitHash: repo.lastCommitHash,
    lastCommitMessage: repo.lastCommitMessage,
    lastCommitDate: repo.lastCommitDate,
    ahead: repo.ahead,
    behind: repo.behind,
    repoId: repo.id,
    repoName: repo.name,
  }));

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto max-w-5xl space-y-6"
    >
      {/* Header */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Branches
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Active branches across all your repositories.
        </p>
      </motion.div>

      {/* Stats bar */}
      <motion.div variants={item} className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 rounded-lg bg-zinc-800/50 px-3 py-1.5 text-xs text-zinc-400">
          <BranchIcon size={13} />
          <span className="font-medium text-white">{branches.length}</span>
          branches
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400">
          <CheckCircle2 size={13} />
          {branches.filter((b) => b.ahead === 0 && b.behind === 0).length} synced
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400">
          <AlertTriangle size={13} />
          {branches.filter((b) => b.behind > 0).length} behind
        </div>
      </motion.div>

      {/* Branch List */}
      <motion.div variants={container} className="space-y-3">
        {branches.map((branch) => (
          <motion.div
            key={`${branch.repoId}-${branch.name}`}
            variants={item}
            className="group rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4 transition-all duration-200 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/10"
          >
            <div className="flex items-center justify-between gap-4">
              {/* Left: Branch Info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800/80">
                    <BranchIcon size={15} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {branch.name}
                    </p>
                    <p className="text-xs text-zinc-600">{branch.repoName}</p>
                  </div>
                </div>
              </div>

              {/* Center: Ahead/Behind */}
              <div className="flex items-center gap-3">
                <div
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${
                    branch.ahead > 0
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-zinc-800/40 text-zinc-600"
                  }`}
                >
                  <ArrowUp size={12} />
                  {branch.ahead} ahead
                </div>
                <div
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${
                    branch.behind > 0
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-zinc-800/40 text-zinc-600"
                  }`}
                >
                  <ArrowDown size={12} />
                  {branch.behind} behind
                </div>
              </div>

              {/* Right: Last commit */}
              <div className="hidden shrink-0 text-right sm:block">
                <p className="max-w-[200px] truncate text-xs text-zinc-400">
                  {branch.lastCommitMessage}
                </p>
                <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px] text-zinc-600">
                  <code className="text-zinc-500">
                    {truncateHash(branch.lastCommitHash)}
                  </code>
                  <span className="flex items-center gap-0.5">
                    <Clock size={10} />
                    {timeAgo(branch.lastCommitDate)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
