import { create } from "zustand";
import type { Repository } from "../types/repository";
import type { Commit } from "../types/commits";
import type { Settings } from "../types/settings";
import type { ActivityEntry } from "../types/api";
import { defaultSettings } from "../types/settings";

const mockRepositories: Repository[] = [
  {
    id: "96ab06a17d05",
    name: "git-controller",
    path: "/home/aruuu-03/git-controller",
    currentBranch: "backend",
    status: "clean",
    lastCommitMessage: "feat: register endpoints and clean demo content",
    lastCommitHash: "96ab06a17d05",
    lastCommitDate: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    lastCommitAuthor: "AryanBaghel-1",
    ahead: 0,
    behind: 0,
    modifiedFiles: 0,
    stagedFiles: 0,
    remoteUrl: null,
  },
];

const mockCommits: Commit[] = [
  {
    hash: "96ab06a17d05a1b2c3d4e5f67890123456789012",
    shortHash: "96ab06a",
    message: "feat: register endpoints and clean demo content",
    author: "AryanBaghel-1",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    repoId: "96ab06a17d05",
    repoName: "git-controller",
    branch: "backend",
    filesChanged: 2,
    additions: 15,
    deletions: 5,
  },
];

const mockActivity: ActivityEntry[] = [
  {
    id: "act-1",
    type: "commit",
    repoName: "git-controller",
    description: "Pushed changes to backend branch",
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    author: "AryanBaghel-1",
  },
  {
    id: "act-2",
    type: "pull",
    repoName: "git-controller",
    description: "Pulled latest changes from master",
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    author: "AryanBaghel-1",
  },
];

// ─── Store Interface ─────────────────────────────────────────────────────────

interface AppState {
  // Repositories
  repositories: Repository[];
  selectedRepoId: string | null;
  reposLoading: boolean;
  setRepositories: (repos: Repository[]) => void;
  setSelectedRepo: (id: string | null) => void;
  addRepository: (repo: Repository) => void;
  removeRepository: (id: string) => void;
  updateRepository: (id: string, updates: Partial<Repository>) => void;

  // Commits
  commits: Commit[];
  commitsLoading: boolean;
  setCommits: (commits: Commit[]) => void;
  addCommit: (commit: Commit) => void;

  // Activity
  activity: ActivityEntry[];
  setActivity: (entries: ActivityEntry[]) => void;
  addActivity: (entry: ActivityEntry) => void;

  // Settings
  settings: Settings;
  setSettings: (settings: Settings) => void;
  updateSettings: (updates: Partial<Settings>) => void;

  // Connection
  isConnected: boolean;
  setConnected: (connected: boolean) => void;

  // Scan
  isScanning: boolean;
  scanProgress: number;
  setScanState: (scanning: boolean, progress?: number) => void;

  // Initialize with mock data
  initialize: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Repositories
  repositories: [],
  selectedRepoId: null,
  reposLoading: false,
  setRepositories: (repositories) => set({ repositories, reposLoading: false }),
  setSelectedRepo: (selectedRepoId) => set({ selectedRepoId }),
  addRepository: (repo) =>
    set((state) => ({ repositories: [...state.repositories, repo] })),
  removeRepository: (id) =>
    set((state) => ({
      repositories: state.repositories.filter((r) => r.id !== id),
    })),
  updateRepository: (id, updates) =>
    set((state) => ({
      repositories: state.repositories.map((r) =>
        r.id === id ? { ...r, ...updates } : r,
      ),
    })),

  // Commits
  commits: [],
  commitsLoading: false,
  setCommits: (commits) => set({ commits, commitsLoading: false }),
  addCommit: (commit) =>
    set((state) => ({ commits: [commit, ...state.commits] })),

  // Activity
  activity: [],
  setActivity: (activity) => set({ activity }),
  addActivity: (entry) =>
    set((state) => ({ activity: [entry, ...state.activity] })),

  // Settings
  settings: defaultSettings,
  setSettings: (settings) => set({ settings }),
  updateSettings: (updates) =>
    set((state) => ({ settings: { ...state.settings, ...updates } })),

  // Connection
  isConnected: false,
  setConnected: (isConnected) => set({ isConnected }),

  // Scan
  isScanning: false,
  scanProgress: 0,
  setScanState: (isScanning, scanProgress = 0) =>
    set({ isScanning, scanProgress }),

  // Initialize
  initialize: () =>
    set({
      repositories: mockRepositories,
      commits: mockCommits,
      activity: mockActivity,
      settings: defaultSettings,
      isConnected: true,
      reposLoading: false,
      commitsLoading: false,
    }),
}));
