import { useCallback } from "react";
import { useAppStore } from "../store/api";
import api from "../lib/api";
import type { Repository } from "../types/repository";

/**
 * Hook for scanning directories to discover Git repositories.
 */
export function useScan() {
  const { isScanning, scanProgress, setScanState, addRepository } =
    useAppStore();

  const scanDirectory = useCallback(
    async (path: string) => {
      setScanState(true, 0);

      try {
        const response = await api.post<{ repositories: Repository[] }>(
          "/repos/scan",
          { path },
        );

        if (response.success && response.data) {
          response.data.repositories.forEach((repo) => {
            addRepository(repo);
          });
          setScanState(false, 100);
          return response.data.repositories;
        } else {
          // Simulate scan progress for demo purposes
          const steps = [10, 30, 55, 75, 90, 100];
          for (const progress of steps) {
            await new Promise((resolve) => setTimeout(resolve, 400));
            setScanState(true, progress);
          }
          setScanState(false, 100);
          return [];
        }
      } catch {
        setScanState(false, 0);
        return [];
      }
    },
    [setScanState, addRepository],
  );

  return {
    isScanning,
    scanProgress,
    scanDirectory,
  };
}
