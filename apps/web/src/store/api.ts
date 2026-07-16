import { create } from "zustand";
import type { Repository } from "../types/repository";
import type { Commit } from "../types/commits";
import type { Settings } from "../types/settings";
import type { ActivityEntry } from "../types/api";
import { defaultSettings } from "../types/settings";

const mockRepositories: Repository[] = [
  {
    id: "1",
    name: "git-controller",
    path: "~/projects/git-controller",
    currentBranch: "main",
    status: "modified",
    lastCommitMessage: "feat: add sidebar navigation",
    lastCommitHash: "a1b2c3d4e5f6789",
    lastCommitDate: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 2,
    behind: 0,
    modifiedFiles: 4,
    stagedFiles: 2,
    remoteUrl: "https://github.com/user/git-controller",
  },
  {
    id: "2",
    name: "web-dashboard",
    path: "~/projects/web-dashboard",
    currentBranch: "feature/auth",
    status: "clean",
    lastCommitMessage: "chore: update dependencies",
    lastCommitHash: "b2c3d4e5f6a78901",
    lastCommitDate: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 0,
    behind: 1,
    modifiedFiles: 0,
    stagedFiles: 0,
    remoteUrl: "https://github.com/user/web-dashboard",
  },
  {
    id: "3",
    name: "api-service",
    path: "~/projects/api-service",
    currentBranch: "develop",
    status: "conflict",
    lastCommitMessage: "fix: resolve merge conflicts",
    lastCommitHash: "c3d4e5f6a7890123",
    lastCommitDate: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 3,
    behind: 5,
    modifiedFiles: 7,
    stagedFiles: 0,
    remoteUrl: "https://github.com/user/api-service",
  },
  {
    id: "4",
    name: "mobile-app",
    path: "~/projects/mobile-app",
    currentBranch: "release/v2.0",
    status: "modified",
    lastCommitMessage: "feat: add push notifications",
    lastCommitHash: "d4e5f6a789012345",
    lastCommitDate: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 1,
    behind: 0,
    modifiedFiles: 2,
    stagedFiles: 1,
    remoteUrl: "https://github.com/user/mobile-app",
  },
  {
    id: "5",
    name: "docs",
    path: "~/projects/docs",
    currentBranch: "main",
    status: "clean",
    lastCommitMessage: "docs: update API reference",
    lastCommitHash: "e5f6a78901234567",
    lastCommitDate: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 0,
    behind: 0,
    modifiedFiles: 0,
    stagedFiles: 0,
    remoteUrl: "https://github.com/user/docs",
  },
  {
    id: "6",
    name: "design-system",
    path: "~/projects/design-system",
    currentBranch: "feat/tokens",
    status: "untracked",
    lastCommitMessage: "refactor: extract color tokens",
    lastCommitHash: "f6a7890123456789",
    lastCommitDate: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    lastCommitAuthor: "Aryan",
    ahead: 0,
    behind: 2,
    modifiedFiles: 3,
    stagedFiles: 0,
    remoteUrl: null,
  },
];

const mockCommits: Commit[] = [
  {
    hash: "a1b2c3d4e5f6789012345678",
    shortHash: "a1b2c3d",
    message: "feat: add sidebar navigation with active states",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    repoId: "1",
    repoName: "git-controller",
    branch: "main",
    filesChanged: 4,
    additions: 120,
    deletions: 15,
  },
  {
    hash: "b2c3d4e5f6a7890123456789",
    shortHash: "b2c3d4e",
    message: "fix: correct navbar layout alignment",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    repoId: "1",
    repoName: "git-controller",
    branch: "main",
    filesChanged: 2,
    additions: 30,
    deletions: 12,
  },
  {
    hash: "c3d4e5f6a78901234567890a",
    shortHash: "c3d4e5f",
    message: "chore: update dependencies to latest",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    repoId: "2",
    repoName: "web-dashboard",
    branch: "feature/auth",
    filesChanged: 1,
    additions: 45,
    deletions: 40,
  },
  {
    hash: "d4e5f6a789012345678901bc",
    shortHash: "d4e5f6a",
    message: "feat: implement JWT token refresh logic",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    repoId: "3",
    repoName: "api-service",
    branch: "develop",
    filesChanged: 5,
    additions: 200,
    deletions: 50,
  },
  {
    hash: "e5f6a78901234567890123cd",
    shortHash: "e5f6a78",
    message: "fix: resolve merge conflicts in auth module",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    repoId: "3",
    repoName: "api-service",
    branch: "develop",
    filesChanged: 3,
    additions: 15,
    deletions: 80,
  },
  {
    hash: "f6a7890123456789012345de",
    shortHash: "f6a7890",
    message: "feat: add push notification support",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    repoId: "4",
    repoName: "mobile-app",
    branch: "release/v2.0",
    filesChanged: 8,
    additions: 340,
    deletions: 20,
  },
  {
    hash: "a78901234567890123456ef0",
    shortHash: "a789012",
    message: "docs: update API reference for v3 endpoints",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    repoId: "5",
    repoName: "docs",
    branch: "main",
    filesChanged: 2,
    additions: 85,
    deletions: 10,
  },
  {
    hash: "890123456789012345678abc",
    shortHash: "8901234",
    message: "refactor: extract color tokens to shared config",
    author: "Aryan",
    authorEmail: "aryan@example.com",
    date: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    repoId: "6",
    repoName: "design-system",
    branch: "feat/tokens",
    filesChanged: 6,
    additions: 150,
    deletions: 90,
  },
];

const mockActivity: ActivityEntry[] = [
  {
    id: "act-1",
    type: "commit",
    repoName: "git-controller",
    description: "Pushed 3 commits to main",
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-2",
    type: "branch",
    repoName: "web-dashboard",
    description: "Created branch feature/auth",
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-3",
    type: "merge",
    repoName: "api-service",
    description: "Merged PR #42 into develop",
    timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-4",
    type: "conflict",
    repoName: "mobile-app",
    description: "Conflict detected on release/v2.0",
    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-5",
    type: "push",
    repoName: "docs",
    description: "Force pushed to staging",
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-6",
    type: "sync",
    repoName: "design-system",
    description: "Synced with remote origin",
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-7",
    type: "pull",
    repoName: "git-controller",
    description: "Pulled latest changes from upstream",
    timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    author: "Aryan",
  },
  {
    id: "act-8",
    type: "commit",
    repoName: "api-service",
    description: "Committed 5 files with AI-generated message",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    author: "Aryan",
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
  setCommits: (commits) => set({ commits, reposLoading: false }),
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
