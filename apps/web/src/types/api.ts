export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface ApiError {
  code: string;
  message: string;
  status: number;
}

export type WebSocketEventType =
  | "repo:updated"
  | "repo:added"
  | "repo:removed"
  | "commit:new"
  | "branch:changed"
  | "sync:start"
  | "sync:complete"
  | "scan:progress"
  | "scan:complete"
  | "error";

export interface WebSocketMessage {
  type: WebSocketEventType;
  payload: unknown;
  timestamp: string;
}

export type ActivityType =
  "push" | "pull" | "merge" | "commit" | "branch" | "conflict" | "sync";

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  repoName: string;
  description: string;
  timestamp: string;
  author: string;
  metadata?: Record<string, unknown>;
}
