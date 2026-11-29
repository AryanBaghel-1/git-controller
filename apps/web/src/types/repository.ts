export type RepoStatus = "clean" | "modified" | "conflict" | "untracked" | "syncing" | "error";

export interface Repository {
    id: string;
    name: string;
    path: string;
    currentBranch: string;
    status: RepoStatus;
    lastCommitMessage: string;
    lastCommitHash: string;
    lastCommitDate: string;
    lastCommitAuthor: string;
    ahead: number;
    behind: number;
    modifiedFiles: number;
    stagedFiles: number;
    remoteUrl: string | null;
}

export interface Branch {
    name: string;
    isActive: boolean;
    lastCommitHash: string;
    lastCommitMessage: string;
    lastCommitDate: string;
    ahead: number;
    behind: number;
    repoId: string;
    repoName: string;
}
