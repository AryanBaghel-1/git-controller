"use client";

import { useEffect, useState } from "react";
import { X, FileEdit, FilePlus, FileX, Loader2, Wand2 } from "lucide-react";
import api from "../../lib/api";
import type { StagedFile, FileStatus } from "../../types/commits";
import type { Repository } from "../../types/repository";

const fileStatusConfig: Record<
  FileStatus,
  { icon: typeof FileEdit; color: string; label: string }
> = {
  added: { icon: FilePlus, color: "text-emerald-400", label: "A" },
  modified: { icon: FileEdit, color: "text-amber-400", label: "M" },
  deleted: { icon: FileX, color: "text-red-400", label: "D" },
  renamed: { icon: FileEdit, color: "text-blue-400", label: "R" },
  untracked: { icon: FilePlus, color: "text-violet-400", label: "?" },
};

interface CommitDialogProps {
  repo: Repository;
  isOpen: boolean;
  onClose: () => void;
  onCommit?: (message: string) => Promise<void> | void;
}

export default function CommitDialog({
  repo,
  isOpen,
  onClose,
  onCommit,
}: CommitDialogProps) {
  const [message, setMessage] = useState("");
  const [isCommitting, setIsCommitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [files, setFiles] = useState<StagedFile[]>([]);

  useEffect(() => {
    if (!isOpen) return;

    async function loadFiles() {
      const response = await api.get<StagedFile[]>(
        `/repositories/${repo.id}/files`,
      );

      if (response.success && response.data) {
        setFiles(response.data);
      }
    }

    loadFiles();
  }, [isOpen, repo.id]);

  if (!isOpen) return null;

  const handleCommit = async () => {
    if (!message.trim()) return;
    setIsCommitting(true);
    await onCommit?.(message);
    setMessage("");
    setIsCommitting(false);
    onClose();
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    const response = await api.post<{ message: string }>(
      `/repositories/${repo.id}/generate-commit-message`,
    );

    if (response.success && response.data?.message) {
      setMessage(response.data.message);
    }

    setIsGenerating(false);
  };

  const totalAdditions = files.reduce((sum, f) => sum + f.additions, 0);
  const totalDeletions = files.reduce((sum, f) => sum + f.deletions, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-lg rounded-2xl border border-zinc-800/60 bg-zinc-900 p-6 shadow-2xl shadow-black/40">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Commit Changes
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {repo.name} · {repo.currentBranch}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Staged Files */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            Changed Files ({files.length})
          </p>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-zinc-800/60 bg-zinc-950/50 p-2">
            {files.map((file) => {
              const config = fileStatusConfig[file.status];
              const Icon = config.icon;
              return (
                <div
                  key={file.path}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-zinc-800/30"
                >
                  <Icon size={14} className={config.color} />
                  <span className="flex-1 truncate text-zinc-300">
                    {file.path}
                  </span>
                  <span className="text-emerald-400">+{file.additions}</span>
                  <span className="text-red-400">-{file.deletions}</span>
                </div>
              );
            })}
            {files.length === 0 && (
              <div className="px-2 py-4 text-center text-xs text-zinc-600">
                No changed files found.
              </div>
            )}
          </div>
          <div className="mt-1.5 flex items-center gap-3 px-1 text-[11px] text-zinc-600">
            <span className="text-emerald-500">+{totalAdditions}</span>
            <span className="text-red-500">-{totalDeletions}</span>
            <span>{files.length} files</span>
          </div>
        </div>

        {/* Commit Message */}
        <div className="mt-5">
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Commit Message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your changes…"
            rows={3}
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950/50 px-3 py-2.5 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
          />
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || files.length === 0}
            className="flex items-center gap-2 rounded-xl bg-zinc-800/70 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Wand2 size={14} />
            )}
            Generate
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              onClick={handleCommit}
              disabled={!message.trim() || isCommitting}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCommitting && <Loader2 size={14} className="animate-spin" />}
              {isCommitting ? "Committing…" : "Commit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
