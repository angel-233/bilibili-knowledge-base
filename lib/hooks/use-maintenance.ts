import { useState, useCallback } from 'react';
import { toast } from 'sonner';

export interface MaintenanceInfo {
  dbSize: number;
  orphanConcepts: number;
  totalVideos: number;
  totalConcepts: number;
}

export function useMaintenance() {
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);
  const [maintenanceLoading, setMaintenanceLoading] = useState(false);

  const loadMaintenanceInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/maintenance');
      const data = await res.json();
      if (data.dbSize !== undefined) {
        setMaintenanceInfo(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const runMaintenance = useCallback(async (action: 'vacuum' | 'orphan-concepts') => {
    setMaintenanceLoading(true);
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        await loadMaintenanceInfo();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch {
      toast.error('操作失败');
    } finally {
      setMaintenanceLoading(false);
    }
  }, [loadMaintenanceInfo]);

  return {
    showMaintenance,
    setShowMaintenance,
    maintenanceInfo,
    setMaintenanceInfo,
    maintenanceLoading,
    setMaintenanceLoading,
    loadMaintenanceInfo,
    runMaintenance,
  };
}
