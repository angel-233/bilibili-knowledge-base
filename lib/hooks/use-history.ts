import { useState, useCallback } from 'react';

export interface HistoryItem {
  id: number;
  bvid: string;
  title: string;
  created_at: string;
  mode?: string;
  feynman_score?: number | null;
  project_id?: number | null;
  project_name?: string | null;
}

export function useHistory(
  setActiveChatVideo: (video: { id: number; title: string } | null) => void
) {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/videos');
      const data = await res.json();
      if (data.videos) {
        setHistory(data.videos);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const deleteVideo = useCallback(async (id: number) => {
    try {
      await fetch(`/api/videos?id=${id}`, { method: 'DELETE' });
      await loadHistory();
      setActiveChatVideo(null);
    } catch (err) {
      console.error(err);
    }
  }, [loadHistory, setActiveChatVideo]);

  const startChatExtraction = useCallback(async (videoId: number, title: string) => {
    try {
      await fetch('/api/videos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId, mode: 'chat' }),
      });
    } catch (err) {
      console.error(err);
    }
    await loadHistory();
  }, [loadHistory]);

  return {
    history,
    setHistory,
    loadHistory,
    deleteVideo,
    startChatExtraction,
  };
}
