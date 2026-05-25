'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, RotateCcw, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FeynmanChallengeProps {
  videoTitle: string;
  onSubmit: (explanation: string) => void;
  onSkip?: () => void;
  loading?: boolean;
}

export function FeynmanChallenge({ videoTitle, onSubmit, onSkip, loading }: FeynmanChallengeProps) {
  const [explanation, setExplanation] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [explanation]);

  const handleSubmit = () => {
    const text = explanation.trim();
    if (!text) return;
    onSubmit(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 border rounded-xl p-6 bg-muted/20">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">费曼挑战</h3>
        <p className="text-xs text-muted-foreground">
          请用一句话解释「{videoTitle}」中最核心的概念——就像你要把它讲给一个完全不懂的人听。
        </p>
      </div>

      <div className="space-y-3">
        <textarea
          ref={textareaRef}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="在这里输入你的一句话解释..."
          rows={2}
          disabled={loading}
          className="w-full min-h-[48px] max-h-[160px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y"
          style={{ lineHeight: '1.5' }}
        />
        <div className="flex items-center justify-between">
          {onSkip && (
            <button
              onClick={onSkip}
              disabled={loading}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              跳过评估
            </button>
          )}
          <div className="ml-auto">
            <Button onClick={handleSubmit} disabled={!explanation.trim() || loading} size="sm">
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Send className="w-3.5 h-3.5 mr-1.5" />
              )}
              提交评估
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FeynmanResultProps {
  score: number;
  feedback: string;
  breakdown?: {
    accuracy: number;
    conciseness: number;
    originality: number;
    teachability: number;
  };
  onContinueChat?: () => void;
  onComplete?: () => void;
}

export function FeynmanResultCard({ score, feedback, breakdown, onContinueChat, onComplete }: FeynmanResultProps) {
  const isPass = score >= 60;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 border rounded-xl p-6 bg-muted/20">
      <div className="text-center space-y-2">
        <div
          className={`inline-flex items-center justify-center w-16 h-16 rounded-full text-2xl font-bold ${
            isPass ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {score}
        </div>
        <p className="text-sm font-medium">{isPass ? '理解合格' : '还有提升空间'}</p>
      </div>

      {breakdown && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: '准确性', value: breakdown.accuracy },
            { label: '简洁性', value: breakdown.conciseness },
            { label: '原创性', value: breakdown.originality },
            { label: '可传授性', value: breakdown.teachability },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-muted/50">
              <span className="text-muted-foreground">{item.label}</span>
              <span className="font-medium">{item.value}/25</span>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <div className="bg-muted/50 border-l-2 border-primary/30 rounded-r-md p-3">
          <p className="text-sm text-foreground/90 leading-relaxed">{feedback}</p>
        </div>
      )}

      <div className="flex items-center justify-center gap-2">
        {!isPass && onContinueChat && (
          <Button variant="outline" size="sm" onClick={onContinueChat}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            继续对话
          </Button>
        )}
        {isPass && onComplete && (
          <Button size="sm" onClick={onComplete}>
            <ArrowRight className="w-3.5 h-3.5 mr-1.5" />
            完成学习
          </Button>
        )}
      </div>
    </div>
  );
}
