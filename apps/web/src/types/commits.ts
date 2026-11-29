export type FileStatus =
  "added" | "modified" | "deleted" | "renamed" | "untracked";

export interface StagedFile {
  path: string;
  status: FileStatus;
  additions: number;
  deletions: number;
  staged?: boolean;
}

export interface Commit {
  hash: string;
  shortHash: string;
  message: string;
  author: string;
  authorEmail: string;
  date: string;
  repoId: string;
  repoName: string;
  branch: string;
  filesChanged: number;
  additions: number;
  deletions: number;
}
