import { useCallback } from 'react';
import { toast } from 'sonner';

export function useBackupRestore(loadHistory: () => Promise<void>) {
  const handleBackup = useCallback(async () => {
    try {
      const res = await fetch('/api/backup');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '导出失败');

      const timestamp = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bilibili-knowledge-backup-${timestamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error('导出失败：' + err.message);
    }
  }, []);

  const handleRestore = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      if (!json.videos || !Array.isArray(json.videos)) {
        throw new Error('无效的备份文件格式');
      }

      const res = await fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos: json.videos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '导入失败');

      toast.success(`导入完成：新增 ${data.inserted} 条，更新 ${data.updated} 条${data.skipped > 0 ? `，跳过 ${data.skipped} 条` : ''}`);
      await loadHistory();
    } catch (err: any) {
      toast.error('导入失败：' + err.message);
    }
  }, [loadHistory]);

  return {
    handleBackup,
    handleRestore,
  };
}
