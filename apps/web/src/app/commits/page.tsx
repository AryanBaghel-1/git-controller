"use client";

import { useEffect } from "react";
import { GitCommitHorizontal, Clock, FileCode2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "../../store/api";
import { timeAgo, truncateHash } from "../../lib/utils";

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
  const { commits, initialize } = useAppStore();

  useEffect(() => {
    if (commits.length === 0) initialize();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
          Commits
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Recent commit history across all repositories.
        </p>
      </motion.div>

      {/* Timeline */}
      <motion.div variants={container} className="relative space-y-3">
        {/* Timeline line */}
        <div className="absolute left-[19px] top-0 bottom-0 w-px bg-zinc-800/60" />

        {commits.map((commit) => (
          <motion.div
            key={commit.hash}
            variants={item}
            className="group relative flex gap-4 pl-1"
          >
            {/* Timeline dot */}
            <div className="relative z-10 mt-3 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-zinc-800 bg-zinc-900 transition-colors group-hover:border-blue-500/50">
              <span className="h-2 w-2 rounded-full bg-zinc-600 transition-colors group-hover:bg-blue-400" />
            </div>

            {/* Card */}
            <div className="flex-1 rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4 transition-all duration-200 hover:border-zinc-700/60 hover:shadow-lg hover:shadow-black/10">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">
                    {commit.message}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                    <span className="font-medium text-zinc-400">
                      {commit.author}
                    </span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-blue-400">
                      {truncateHash(commit.hash)}
                    </span>
                    <span className="rounded bg-zinc-800/60 px-1.5 py-0.5 text-zinc-500">
                      {commit.repoName}
                    </span>
                    <span className="flex items-center gap-1 text-zinc-600">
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
      </motion.div>
    </motion.div>
  );
}
