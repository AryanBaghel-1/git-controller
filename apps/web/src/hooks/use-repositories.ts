import { useEffect } from "react";
import { useAppStore } from "../store/api";
import api from "../lib/api";
import type { Repository } from "../types/repository";

/**
 * Hook to access and manage repositories.
 * Initializes mock data on first load, with API fallback ready.
 */
export function useRepositories() {
  const {
    repositories,
    reposLoading,
    selectedRepoId,
    setRepositories,
    setSelectedRepo,
    addRepository,
    removeRepository,
    updateRepository,
    initialize,
  } = useAppStore();

  useEffect(() => {
    if (repositories.length === 0 && !reposLoading) {
      // Try to fetch from API, fall back to mock data
      fetchRepositories();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchRepositories() {
    const response = await api.get<Repository[]>("/repos");
    if (response.success && response.data) {
      setRepositories(response.data);
    } else {
      // Fall back to mock data
      initialize();
    }
  }

  function getRepositoryById(id: string): Repository | undefined {
    return repositories.find((r) => r.id === id);
  }

  const selectedRepo = selectedRepoId
    ? getRepositoryById(selectedRepoId)
    : undefined;

  return {
    repositories,
    loading: reposLoading,
    selectedRepo,
    selectedRepoId,
    fetchRepositories,
    getRepositoryById,
    setSelectedRepo,
    addRepository,
    removeRepository,
    updateRepository,
  };
}
