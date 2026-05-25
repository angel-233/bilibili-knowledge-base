'use client';

import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

const STEPS = [
  '解析视频链接',
  '提取字幕内容',
  '发送给 AI 分析',
  '构建知识框架',
  '准备对话学习',
];

interface LoadingStepsProps {
  currentStep: number;
}

export function LoadingSteps({ currentStep }: LoadingStepsProps) {
  const [displayStep, setDisplayStep] = useState(0);

  useEffect(() => {
    setDisplayStep(currentStep);
  }, [currentStep]);

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      {STEPS.map((label, idx) => {
        const isDone = idx < displayStep;
        const isActive = idx === displayStep;
        return (
          <div
            key={label}
            className={`flex items-center gap-3 transition-opacity duration-500 ${
              isActive ? 'opacity-100' : isDone ? 'opacity-70' : 'opacity-30'
            }`}
          >
            {isDone ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : isActive ? (
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin shrink-0" />
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-muted-foreground shrink-0" />
            )}
            <span
              className={`text-sm ${
                isActive ? 'font-medium text-foreground' : 'text-muted-foreground'
              }`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
