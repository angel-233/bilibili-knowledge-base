import { useState, useCallback } from 'react';

export function useBatchDelete(
  loadHistory: () => Promise<void>,
  loadProjects: () => Promise<void>
) {
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showBatchDeleteConfirm, setShowBatchDeleteConfirm] = useState(false);

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllVisible = useCallback((visibleIds: number[]) => {
    setSelectedIds(new Set(visibleIds));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const batchDelete = useCallback(async () => {
    if (selectedIds.size === 0) return;
    try {
      const ids = Array.from(selectedIds).join(',');
      await fetch(`/api/videos?ids=${ids}`, { method: 'DELETE' });
      await loadHistory();
      await loadProjects();
      setSelectedIds(new Set());
      setBatchMode(false);
      setShowBatchDeleteConfirm(false);
    } catch (err) {
      console.error(err);
    }
  }, [selectedIds, loadHistory, loadProjects]);

  return {
    batchMode,
    setBatchMode,
    selectedIds,
    setSelectedIds,
    showBatchDeleteConfirm,
    setShowBatchDeleteConfirm,
    toggleSelect,
    selectAllVisible,
    clearSelection,
    batchDelete,
  };
}
