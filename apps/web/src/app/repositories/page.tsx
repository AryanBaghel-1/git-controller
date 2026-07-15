"use client";
import { useEffect, useState } from "react";
import { LayoutGrid, List, Search, ScanLine, X, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "../../store/api";
import { useScan } from "../../hooks/use-scan";
import RepositoryCard from "../../components/repositories/repository-card";
import RepositoryTable from "../../components/repositories/repository-table";
import CommitDialog from "../../components/repositories/commit-dialog";
import type { Repository } from "../../types/repository";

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

export default function RepositoriesPage() {
  const {
    repositories,
    initialize,
    addCommit,
    updateRepository,
    addActivity,
  } = useAppStore();
  const [view, setView] = useState<"grid" | "table">("grid");
  const [search, setSearch] = useState("");
  const [commitRepo, setCommitRepo] = useState<Repository | null>(null);
  
  const [isScanOpen, setIsScanOpen] = useState(false);
  const [scanPath, setScanPath] = useState("");
  const { isScanning, scanProgress, scanDirectory } = useScan();

  const handleStartScan = async () => {
    if (!scanPath.trim()) return;
    
    // Trigger progress scan animation
    await scanDirectory(scanPath);
    
    // Choose a non-existing repo name for prototype demo
    const names = ["micro-service", "analytics-dashboard", "kubernetes-configs", "legacy-backend"];
    const paths = ["~/projects/micro-service", "~/projects/analytics-dashboard", "~/projects/kubernetes-configs", "~/projects/legacy-backend"];
    
    let indexToUse = 0;
    for (let i = 0; i < names.length; i++) {
      if (!repositories.some(r => r.name === names[i])) {
        indexToUse = i;
        break;
      }
    }

    const newId = String(repositories.length + 1);
    const newRepoName = names[indexToUse] || `repo-${newId}`;
    const newRepoPath = paths[indexToUse] || `${scanPath}/${newRepoName}`;

    // Add repo to Zustand store
    useAppStore.getState().addRepository({
      id: newId,
      name: newRepoName,
      path: newRepoPath,
      currentBranch: "main",
      status: "clean",
      lastCommitMessage: "chore: initial repository configuration",
      lastCommitHash: Math.random().toString(16).substring(2, 18),
      lastCommitDate: new Date().toISOString(),
      lastCommitAuthor: "Aryan",
      ahead: 0,
      behind: 0,
      modifiedFiles: 0,
      stagedFiles: 0,
      remoteUrl: `https://github.com/aryan-baghel/${newRepoName}`,
    });

    // Add activity
    addActivity({
      id: "act-scan-" + Date.now(),
      type: "sync",
      repoName: newRepoName,
      description: `Discovered and indexed new repository at ${newRepoPath}`,
      timestamp: new Date().toISOString(),
      author: "Aryan",
    });

    setIsScanOpen(false);
    setScanPath("");
  };

  useEffect(() => {
    if (repositories.length === 0) initialize();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = repositories.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.currentBranch.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto max-w-6xl space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Repositories
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {repositories.length} repositories tracked.
          </p>
        </div>
        <button
          onClick={() => setIsScanOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
        >
          <ScanLine size={15} />
          Scan for Repos
        </button>
      </motion.div>

      {/* Toolbar */}
      <motion.div variants={item} className="flex items-center gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter repositories…"
            className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 pl-9 pr-3 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
          />
        </div>

        {/* View toggle */}
        <div className="flex rounded-lg border border-zinc-800 bg-zinc-900/60">
          <button
            onClick={() => setView("grid")}
            className={`rounded-l-lg p-2 transition-colors ${
              view === "grid"
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            onClick={() => setView("table")}
            className={`rounded-r-lg p-2 transition-colors ${
              view === "table"
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <List size={16} />
          </button>
        </div>
      </motion.div>

      {/* Content */}
      <motion.div variants={item}>
        {view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((repo) => (
              <RepositoryCard
                key={repo.id}
                repo={repo}
                onCommit={setCommitRepo}
              />
            ))}
          </div>
        ) : (
          <RepositoryTable repositories={filtered} onCommit={setCommitRepo} />
        )}
      </motion.div>

      {/* Commit Dialog */}
      {commitRepo && (
        <CommitDialog
          repo={commitRepo}
          isOpen={!!commitRepo}
          onClose={() => setCommitRepo(null)}
          onCommit={(message) => {
            const commitHash = Math.random().toString(16).substring(2, 18) + Math.random().toString(16).substring(2, 18);
            const shortHash = commitHash.substring(0, 7);
            
            // 1. Add commit to state
            addCommit({
              hash: commitHash,
              shortHash,
              message,
              author: "Aryan",
              authorEmail: "aryan@example.com",
              date: new Date().toISOString(),
              repoId: commitRepo.id,
              repoName: commitRepo.name,
              branch: commitRepo.currentBranch,
              filesChanged: commitRepo.modifiedFiles || 3,
              additions: 12,
              deletions: 4,
            });

            // 2. Update repository state
            updateRepository(commitRepo.id, {
              status: "clean",
              modifiedFiles: 0,
              stagedFiles: 0,
              lastCommitMessage: message,
              lastCommitHash: commitHash,
              lastCommitDate: new Date().toISOString(),
              lastCommitAuthor: "Aryan",
              ahead: commitRepo.ahead + 1,
            });

            // 3. Add to activity log
            addActivity({
              id: "act-" + Date.now(),
              type: "commit",
              repoName: commitRepo.name,
              description: `Committed: "${message}" on ${commitRepo.currentBranch}`,
              timestamp: new Date().toISOString(),
              author: "Aryan",
            });

            setCommitRepo(null);
          }}
        />
      )}

      {/* Scan Modal */}
      {isScanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !isScanning && setIsScanOpen(false)}
          />

          {/* Dialog */}
          <div className="relative w-full max-w-md rounded-2xl border border-zinc-800/60 bg-zinc-900 p-6 shadow-2xl shadow-black/40 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Scan for Git Repositories
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Search local directories to discover repositories.
                </p>
              </div>
              {!isScanning && (
                <button
                  onClick={() => setIsScanOpen(false)}
                  className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Input path */}
            <div className="space-y-2">
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                Directory Path
              </label>
              <input
                type="text"
                disabled={isScanning}
                value={scanPath}
                onChange={(e) => setScanPath(e.target.value)}
                placeholder="/home/user/projects"
                className="w-full h-9 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 disabled:opacity-50"
              />
            </div>

            {/* Progress Bar (Visible only when scanning) */}
            {isScanning && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="flex items-center gap-2">
                    <Loader2 size={13} className="animate-spin text-blue-500" />
                    Scanning directory...
                  </span>
                  <span>{scanProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-300"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                disabled={isScanning}
                onClick={() => setIsScanOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={!scanPath.trim() || isScanning}
                onClick={handleStartScan}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isScanning ? "Scanning..." : "Scan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
