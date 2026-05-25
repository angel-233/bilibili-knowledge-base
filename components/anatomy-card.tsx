'use client';

import { useState } from 'react';
import { AnatomyResult } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Lightbulb,
  ListOrdered,
  Link2,
  Scale,
  User,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Target,
  MessageCircle,
  Footprints,
  Layers,
  ChevronRight,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';

interface AnatomyCardProps {
  data: AnatomyResult;
}

function StrengthBadge({ strength }: { strength: string }) {
  const map: Record<string, string> = {
    strong: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
    moderate: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
    weak: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  };
  const label: Record<string, string> = {
    strong: '强',
    moderate: '中',
    weak: '弱',
  };
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[strength] || map.weak}`}
    >
      {label[strength] || strength}
    </span>
  );
}

function DifficultyBadge({ level }: { level?: string }) {
  const map: Record<string, string> = {
    入门: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
    进阶: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
    高阶: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  };
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[level || ''] || map['入门']}`}
    >
      {level || '未知'}
    </span>
  );
}

function LevelTabs({
  data,
}: {
  data: NonNullable<AnatomyResult['three_levels']>;
}) {
  const [active, setActive] = useState<'intuition' | 'principle' | 'application'>('intuition');
  const tabs = [
    { key: 'intuition' as const, label: '直觉层', desc: '先懂大意' },
    { key: 'principle' as const, label: '原理层', desc: '再懂机制' },
    { key: 'application' as const, label: '应用层', desc: '最后会用' },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Layers className="w-5 h-5 text-indigo-500" />
          由浅入深
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActive(tab.key)}
              className={`flex-1 text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                active === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              <div className="font-medium">{tab.label}</div>
              <div
                className={`text-xs ${
                  active === tab.key
                    ? 'text-primary-foreground/80'
                    : 'text-muted-foreground'
                }`}
              >
                {tab.desc}
              </div>
            </button>
          ))}
        </div>
        <div className="text-sm leading-relaxed">
          {active === 'intuition' && <p>{data.intuition}</p>}
          {active === 'principle' && <p>{data.principle}</p>}
          {active === 'application' && <p>{data.application}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function AnatomyCard({ data }: AnatomyCardProps) {
  return (
    <div className="space-y-4">
      {/* 1. 认知钩子 */}
      {data.one_sentence_hook && (
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-6 text-center">
          <Sparkles className="w-6 h-6 text-primary mx-auto mb-3" />
          <p className="text-lg font-medium text-foreground leading-relaxed">
            “{data.one_sentence_hook}”
          </p>
        </div>
      )}

      {/* 2. 核心论点 */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              核心论点
            </CardTitle>
            {data.difficulty_level && <DifficultyBadge level={data.difficulty_level} />}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm leading-relaxed">{data.core_thesis}</p>
          {data.why_it_matters && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">
                为什么这对你重要
              </p>
              <p className="text-sm leading-relaxed">{data.why_it_matters}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 由浅入深 */}
      {data.three_levels && <LevelTabs data={data.three_levels} />}

      {/* 4. 概念地图 */}
      {data.concept_map && data.concept_map.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="w-5 h-5 text-emerald-500" />
              概念地图
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.concept_map.map((concept, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{concept.core_concept}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    <div className="flex flex-wrap gap-1">
                      {concept.related_concepts.map((rc, j) => (
                        <span
                          key={j}
                          className="text-xs bg-secondary px-2 py-0.5 rounded-full"
                        >
                          {rc}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">类比：</span>
                    {concept.analogy}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 5. 前提假设 + 逻辑链 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ListOrdered className="w-5 h-5 text-blue-500" />
              前提假设
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {data.premises.map((p, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-muted-foreground shrink-0">{i + 1}.</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Link2 className="w-5 h-5 text-purple-500" />
              逻辑链
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {data.logic_chain.map((step, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-muted-foreground shrink-0">{i + 1}.</span>
                  <span>{step.replace(/^步骤\d+[:：]\s*/, '')}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* 6. 关键证据 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Scale className="w-5 h-5 text-orange-500" />
            关键证据
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.key_evidence.map((ev, i) => (
              <div key={i} className="border rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{ev.claim}</span>
                  <StrengthBadge strength={ev.strength} />
                </div>
                <p className="text-xs text-muted-foreground">{ev.source}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 7. 常见误解 */}
      {data.common_misconceptions && data.common_misconceptions.length > 0 && (
        <Card className="border-amber-200 dark:border-amber-900">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              常见误解
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {data.common_misconceptions.map((m, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-amber-500 shrink-0">✕</span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* 8. 作者偏见 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="w-5 h-5 text-pink-500" />
            作者偏见
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{data.author_bias}</p>
        </CardContent>
      </Card>

      {/* 9. 学习路径 */}
      {data.learning_path &&
        (data.learning_path.prerequisites.length > 0 ||
          data.learning_path.next_steps.length > 0 ||
          data.learning_path.resources.length > 0) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Footprints className="w-5 h-5 text-sky-500" />
                学习路径
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.learning_path.prerequisites.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      前置知识
                    </p>
                    <ul className="space-y-1">
                      {data.learning_path.prerequisites.map((p, i) => (
                        <li key={i} className="text-sm flex gap-2">
                          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {data.learning_path.next_steps.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      下一步探索
                    </p>
                    <ul className="space-y-1">
                      {data.learning_path.next_steps.map((p, i) => (
                        <li key={i} className="text-sm flex gap-2">
                          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {data.learning_path.resources.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      推荐资源
                    </p>
                    <ul className="space-y-1">
                      {data.learning_path.resources.map((p, i) => (
                        <li key={i} className="text-sm flex gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

      {/* 10. 实战清单 */}
      {data.action_items && data.action_items.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="w-5 h-5 text-rose-500" />
              实战清单
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.action_items.map((item, i) => (
                <div key={i} className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">
                      {i === 0 ? '本周行动' : i === 1 ? '本月实践' : '长期习惯'}
                    </p>
                    <p className="text-sm text-muted-foreground">{item}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 11. 思考提问 */}
      {data.reflection_questions && data.reflection_questions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="w-5 h-5 text-violet-500" />
              思考提问
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.reflection_questions.map((q, i) => (
                <div
                  key={i}
                  className="bg-violet-50 dark:bg-violet-950/30 rounded-lg p-3"
                >
                  <div className="flex gap-2">
                    <MessageCircle className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                    <p className="text-sm leading-relaxed">{q}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
