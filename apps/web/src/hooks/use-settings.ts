import { useCallback } from "react";
import { useAppStore } from "../store/api";
import api from "../lib/api";
import type { Settings } from "../types/settings";

/**
 * Hook for reading and updating application settings.
 */
export function useSettings() {
  const { settings, setSettings, updateSettings } = useAppStore();

  const loadSettings = useCallback(async () => {
    const response = await api.get<Settings>("/settings/");
    if (response.success && response.data) {
      setSettings(response.data);
    }
    // If API is unavailable, keep the default settings from store
  }, [setSettings]);

  const saveSettings = useCallback(
    async (updates: Partial<Settings>) => {
      // Optimistically update local state
      updateSettings(updates);

      // Attempt to persist to backend
      const response = await api.put("/settings/", {
        ...settings,
        ...updates,
      });

      if (!response.success) {
        console.warn(
          "Failed to save settings to backend, changes are local only.",
        );
      }
    },
    [settings, updateSettings],
  );

  return {
    settings,
    loadSettings,
    saveSettings,
    updateSettings,
  };
}
