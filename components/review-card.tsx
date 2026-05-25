'use client';

import { useState } from 'react';
import { Eye, EyeOff, RotateCcw, ThumbsUp, ThumbsDown, CheckCircle, HelpCircle, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface ReviewCardProps {
  conceptLabel: string;
  conceptDescription: string | null;
  videoId?: number | null;
  videoTitle?: string | null;
  onRate: (rating: 0 | 1 | 2 | 3 | 4 | 5) => void;
  onSkip: () => void;
}

export function ReviewFlashcard({ conceptLabel, conceptDescription, videoId, videoTitle, onRate, onSkip }: ReviewCardProps) {
  const [flipped, setFlipped] = useState(false);

  const handleFlip = () => setFlipped((v) => !v);

  const handleRate = (rating: 0 | 1 | 2 | 3 | 4 | 5) => {
    setFlipped(false);
    onRate(rating);
  };

  return (
    <div className="w-full max-w-lg mx-auto space-y-4">
      <div
        onClick={handleFlip}
        className={`relative min-h-[200px] rounded-2xl border bg-background p-6 cursor-pointer transition-all duration-300 shadow-sm hover:shadow-md ${
          flipped ? 'bg-amber-50/50 border-amber-200' : ''
        }`}
      >
        <div className="absolute top-3 right-3 text-muted-foreground">
          {flipped ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </div>
        <div className="flex flex-col items-center justify-center min-h-[160px] text-center">
          {!flipped ? (
            <>
              <h3 className="text-xl font-semibold text-foreground">{conceptLabel}</h3>
              <p className="text-xs text-muted-foreground mt-2">点击查看释义</p>
              {videoId && videoTitle && (
                <Link
                  href={`/?videoId=${videoId}`}
                  className="inline-flex items-center gap-0.5 text-xs text-primary mt-2 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  来自: {videoTitle.slice(0, 20)}{videoTitle.length > 20 ? '...' : ''}
                </Link>
              )}
            </>
          ) : (
            <>
              <h3 className="text-lg font-medium text-foreground mb-3">{conceptLabel}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {conceptDescription || '暂无释义'}
              </p>
              {videoId && videoTitle && (
                <Link
                  href={`/?videoId=${videoId}`}
                  className="inline-flex items-center gap-0.5 text-xs text-primary mt-3 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  来自: {videoTitle.slice(0, 20)}{videoTitle.length > 20 ? '...' : ''}
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {!flipped ? (
        <div className="flex items-center justify-center gap-2">
          <Button variant="ghost" size="sm" onClick={onSkip}>
            跳过
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-center text-muted-foreground">你对这个概念的掌握程度？</p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRate(0)}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <ThumbsDown className="w-3.5 h-3.5 mr-1" />
              完全不会
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRate(2)}
              className="text-amber-600 border-amber-200 hover:bg-amber-50"
            >
              <HelpCircle className="w-3.5 h-3.5 mr-1" />
              有点模糊
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRate(4)}
              className="text-blue-600 border-blue-200 hover:bg-blue-50"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              记得大概
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRate(5)}
              className="text-green-600 border-green-200 hover:bg-green-50"
            >
              <CheckCircle className="w-3.5 h-3.5 mr-1" />
              完全掌握
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
