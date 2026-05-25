import { useState, useCallback } from 'react';

export function useManualInput(
  loadHistory: () => Promise<void>,
  setActiveChatVideo: (video: { id: number; title: string } | null) => void,
  setLoading: (loading: boolean) => void,
  setStep: (step: number) => void,
  setError: (error: string) => void
) {
  const [showManual, setShowManual] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualSubtitle, setManualSubtitle] = useState('');

  const handleManualSubmit = useCallback(async () => {
    setError('');
    setLoading(true);
    setStep(2);

    try {
      const saveRes = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: manualTitle, subtitle: manualSubtitle }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.error || '保存失败');
      }

      setShowManual(false);
      setManualTitle('');
      setManualSubtitle('');
      await loadHistory();
      if (saveData.id) {
        try {
          await fetch('/api/videos', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: saveData.id, mode: 'chat' }),
          });
        } catch {
          // ignore patch error
        }
        setActiveChatVideo({ id: saveData.id, title: saveData.title || '未命名视频' });
      }
    } catch (err: any) {
      setError(err?.message || '未知错误');
    } finally {
      setLoading(false);
    }
  }, [manualTitle, manualSubtitle, loadHistory, setActiveChatVideo, setLoading, setStep, setError]);

  return {
    showManual,
    setShowManual,
    manualTitle,
    setManualTitle,
    manualSubtitle,
    setManualSubtitle,
    handleManualSubmit,
  };
}
