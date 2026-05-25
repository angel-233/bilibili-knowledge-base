'use client';

import { useState } from 'react';
import { ArrowRight, GraduationCap, RotateCcw, Rocket, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LearningMode } from '@/lib/types';

interface ModeSelectorProps {
  chapterTitle: string;
  onSelect: (mode: LearningMode) => void;
  onBack: () => void;
  loading?: boolean;
}

const MODES: Array<{
  id: LearningMode;
  label: string;
  description: string;
  icon: React.ReactNode;
  firstMessage: string;
}> = [
  {
    id: 'beginner',
    label: '零基础模式',
    description: '从零开始，逐步引导，适合完全没接触过的内容',
    icon: <GraduationCap className="w-4 h-4" />,
    firstMessage: '请开始讲解这个章节的核心内容',
  },
  {
    id: 'review',
    label: '复习模式',
    description: '先列出要点清单，你标记已知/未知，我只讲你没掌握的',
    icon: <RotateCcw className="w-4 h-4" />,
    firstMessage: '请先列出这个章节的5个核心要点，让我检查哪些已经掌握了',
  },
  {
    id: 'advanced',
    label: '深化模式',
    description: '直接讨论进阶话题、边缘案例和实际应用中的陷阱',
    icon: <Rocket className="w-4 h-4" />,
    firstMessage: '我已经看过这个视频，请直接讨论这个章节的进阶话题、边缘案例和常见误区',
  },
];

export function ModeSelector({ chapterTitle, onSelect, onBack, loading }: ModeSelectorProps) {
  const [selected, setSelected] = useState<LearningMode | null>(null);

  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto py-12 text-center space-y-3">
        <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
        <p className="text-sm text-muted-foreground">准备教学方案...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 border rounded-xl p-6 bg-muted/20">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">选择学习模式</h3>
        <p className="text-xs text-muted-foreground">
          章节「{chapterTitle}」—— 你希望以什么方式学习？
        </p>
      </div>

      <div className="space-y-2">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setSelected(mode.id)}
            className={`w-full text-left rounded-lg border transition-colors p-3 ${
              selected === mode.id
                ? 'border-primary bg-primary/5'
                : 'border-input hover:bg-muted/50'
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mt-0.5 ${
                  selected === mode.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {mode.icon}
              </span>
              <div className="min-w-0">
                <div
                  className={`text-sm font-medium ${
                    selected === mode.id ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {mode.label}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {mode.description}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-xs">
          返回重选章节
        </Button>
        <Button
          onClick={() => selected && onSelect(selected)}
          disabled={!selected}
          className="flex-1"
          size="sm"
        >
          <ArrowRight className="w-4 h-4 mr-1.5" />
          开始学习
        </Button>
      </div>
    </div>
  );
}

export function getFirstMessageForMode(mode: LearningMode): string {
  return MODES.find((m) => m.id === mode)?.firstMessage || '请开始讲解这个章节的核心内容';
}

export function getModeInstruction(mode: LearningMode): string {
  switch (mode) {
    case 'beginner':
      return '学生是零基础，需要从零开始逐步引导。用通俗的语言，多举例子，不要假设学生有任何前置知识。';
    case 'review':
      return '学生已经看过视频，对内容有大致印象。请先列出本章节5个核心要点，让学生确认哪些已掌握。之后学生将指出没掌握的部分，你只针对那些部分详细讲解。';
    case 'advanced':
      return '学生已经掌握基础内容。请直接讨论进阶话题、边缘案例、实际应用中的常见误区和陷阱，以及与其他知识点的深层联系。';
    default:
      return '';
  }
}
