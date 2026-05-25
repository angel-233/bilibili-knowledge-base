'use client';

import { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Brain, CheckCircle, Loader2, Settings, X, Plus, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { ReviewFlashcard } from '@/components/review-card';
import { Button } from '@/components/ui/button';

interface SrsSettings {
  dailyNewCardLimit: number;
  dailyReviewLimit: number;
}

const DEFAULT_SETTINGS: SrsSettings = {
  dailyNewCardLimit: 10,
  dailyReviewLimit: 20,
};

function loadSettings(): SrsSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem('srs_settings');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      dailyNewCardLimit: Math.max(0, Math.min(50, Number(parsed.dailyNewCardLimit) || DEFAULT_SETTINGS.dailyNewCardLimit)),
      dailyReviewLimit: Math.max(0, Math.min(100, Number(parsed.dailyReviewLimit) || DEFAULT_SETTINGS.dailyReviewLimit)),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: SrsSettings) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('srs_settings', JSON.stringify(settings));
}

interface ReviewCardItem {
  id: number;
  concept_id: number;
  concept_label: string;
  concept_description: string | null;
  video_id: number | null;
  video_title: string | null;
  repetitions: number;
}

export default function ReviewsPage() {
  const [cards, setCards] = useState<ReviewCardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<SrsSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);
  const [totalDue, setTotalDue] = useState(0);

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const s = loadSettings();
      setSettings(s);
      const params = new URLSearchParams();
      params.set('newCardLimit', String(s.dailyNewCardLimit));
      params.set('reviewLimit', String(s.dailyReviewLimit));
      const res = await fetch(`/api/reviews/today?${params.toString()}`);
      const data = await res.json();
      if (data.cards) {
        setCards(data.cards);
        setCurrentIndex(0);
        setCompleted(data.cards.length === 0);
      }
      if (data.totalDue != null) {
        setTotalDue(data.totalDue);
      }
    } catch {
      setError('加载复习卡片失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleRate = async (rating: 0 | 1 | 2 | 3 | 4 | 5) => {
    const card = cards[currentIndex];
    if (!card) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id, rating }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || '提交失败');
      }
      if (currentIndex >= cards.length - 1) {
        setCompleted(true);
      } else {
        setCurrentIndex((i) => i + 1);
      }
    } catch (err: any) {
      setError(err?.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = () => {
    if (currentIndex >= cards.length - 1) {
      setCompleted(true);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const applySettings = () => {
    saveSettings(settingsForm);
    setSettings(settingsForm);
    setShowSettings(false);
    loadCards();
  };

  const newCardCount = cards.filter((c) => c.repetitions === 0).length;
  const reviewCardCount = cards.filter((c) => c.repetitions > 0).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
          <h1 className="text-xl font-semibold">今日复习完成</h1>
          <p className="text-sm text-muted-foreground">所有到期卡片已复习完毕</p>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              返回首页
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <Brain className="w-12 h-12 text-muted-foreground mx-auto" />
          <h1 className="text-xl font-semibold">暂无复习卡片</h1>
          <p className="text-sm text-muted-foreground">完成视频学习后，概念会自动加入复习队列</p>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              返回首页
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentIndex];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-1" />
              返回
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSettingsForm(settings);
                setShowSettings((v) => !v);
              }}
              className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
              title="复习设置"
            >
              <Settings className="w-4 h-4" />
            </button>
            <div className="text-xs text-muted-foreground">
              {currentIndex + 1} / {cards.length}
            </div>
          </div>
        </div>

        {/* Settings panel */}
        {showSettings && (
          <div className="border rounded-xl p-4 bg-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">复习设置</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1 rounded-md hover:bg-muted"
              >
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">每日新卡上限</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSettingsForm((s) => ({ ...s, dailyNewCardLimit: Math.max(0, s.dailyNewCardLimit - 1) }))}
                    className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-muted"
                  >
                    <MinusIcon />
                  </button>
                  <span className="text-sm font-medium w-6 text-center">{settingsForm.dailyNewCardLimit}</span>
                  <button
                    onClick={() => setSettingsForm((s) => ({ ...s, dailyNewCardLimit: Math.min(50, s.dailyNewCardLimit + 1) }))}
                    className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-muted"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">每日复习上限</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSettingsForm((s) => ({ ...s, dailyReviewLimit: Math.max(0, s.dailyReviewLimit - 5) }))}
                    className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-muted"
                  >
                    <MinusIcon />
                  </button>
                  <span className="text-sm font-medium w-6 text-center">{settingsForm.dailyReviewLimit}</span>
                  <button
                    onClick={() => setSettingsForm((s) => ({ ...s, dailyReviewLimit: Math.min(100, s.dailyReviewLimit + 5) }))}
                    className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-muted"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={applySettings}>
                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                保存并刷新
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowSettings(false)}>
                取消
              </Button>
            </div>
          </div>
        )}

        {/* Daily quota info */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {reviewCardCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 text-blue-700">
              <RotateCcw className="w-3 h-3" />
              复习 {reviewCardCount}/{settings.dailyReviewLimit}
            </span>
          )}
          {newCardCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-green-50 text-green-700">
              <Plus className="w-3 h-3" />
              新卡 {newCardCount}/{settings.dailyNewCardLimit}
            </span>
          )}
        </div>

        {/* Progress */}
        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentIndex) / cards.length) * 100}%` }}
          />
        </div>

        {error && (
          <div className="text-sm text-red-500 text-center">{error}</div>
        )}

        <ReviewFlashcard
          key={currentCard.id}
          conceptLabel={currentCard.concept_label}
          conceptDescription={currentCard.concept_description}
          videoId={currentCard.video_id}
          videoTitle={currentCard.video_title}
          onRate={handleRate}
          onSkip={handleSkip}
        />
      </div>
    </div>
  );
}

function MinusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground">
      <path d="M2.5 6h7" />
    </svg>
  );
}
