"use client";

import { useEffect } from "react";
import {
  GitCommitHorizontal,
  GitBranch,
  GitMerge,
  ArrowUpFromLine,
  ArrowDownToLine,
  AlertTriangle,
  RefreshCw,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "../../store/api";
import { timeAgo } from "../../lib/utils";
import type { ActivityType } from "../../types/api";

const activityIcons: Record<
  ActivityType,
  { icon: typeof GitCommitHorizontal; color: string; bg: string }
> = {
  commit: {
    icon: GitCommitHorizontal,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  push: {
    icon: ArrowUpFromLine,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  pull: {
    icon: ArrowDownToLine,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
  },
  merge: {
    icon: GitMerge,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
  },
  branch: {
    icon: GitBranch,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  conflict: {
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-500/10",
  },
  sync: {
    icon: RefreshCw,
    color: "text-teal-400",
    bg: "bg-teal-500/10",
  },
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, x: -8 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: "easeOut" as const },
  },
};

export default function ActivityPage() {
  const { activity, initialize } = useAppStore();

  useEffect(() => {
    if (activity.length === 0) initialize();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Group activities by day
  const grouped = activity.reduce<Record<string, typeof activity>>(
    (acc, entry) => {
      const day = new Date(entry.timestamp).toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      });
      if (!acc[day]) acc[day] = [];
      acc[day].push(entry);
      return acc;
    },
    {}
  );

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto max-w-4xl space-y-6"
    >
      {/* Header */}
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Activity
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Chronological log of all Git events across your repositories.
        </p>
      </motion.div>

      {/* Activity Feed */}
      {Object.entries(grouped).map(([day, entries]) => (
        <motion.div key={day} variants={item} className="space-y-2">
          {/* Day Header */}
          <div className="sticky top-0 z-10 -mx-1 bg-zinc-950/80 px-1 py-2 backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {day}
            </p>
          </div>

          {/* Entries */}
          <div className="space-y-1.5">
            {entries.map((entry) => {
              const config = activityIcons[entry.type];
              const Icon = config.icon;

              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-zinc-800/30"
                >
                  {/* Icon */}
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.bg}`}
                  >
                    <Icon size={15} className={config.color} />
                  </div>

                  {/* Description */}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-zinc-300">
                      <span className="font-medium text-white">
                        {entry.repoName}
                      </span>
                      {" — "}
                      {entry.description}
                    </p>
                  </div>

                  {/* Time */}
                  <div className="flex shrink-0 items-center gap-1 text-xs text-zinc-600">
                    <Clock size={11} />
                    {timeAgo(entry.timestamp)}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
