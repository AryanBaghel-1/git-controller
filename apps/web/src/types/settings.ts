export interface Settings {
  scanDirectory: string;
  autoCommit: boolean;
  notifications: boolean;
  commitPrefix: string;
  syncIntervalMinutes: number;
  aiSuggestions: boolean;
  darkMode: boolean;
}

export const defaultSettings: Settings = {
  scanDirectory: "",
  autoCommit: false,
  notifications: true,
  commitPrefix: "",
  syncIntervalMinutes: 5,
  aiSuggestions: true,
  darkMode: true,
};
