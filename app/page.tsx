'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Brain, History, Trash2, FileText, Settings, Network, Download, Upload, Star, Moon, Sun, RotateCcw, ChevronRight, Folder, FolderOpen, Plus, X, FolderInput, CheckSquare, Square, Database, Wrench } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { toggleTheme } from '@/components/theme-provider';
import { Input } from '@/components/ui/input';
import { VideoInput } from '@/components/video-input';
import { LoadingSteps } from '@/components/loading-steps';
import { ChatExtraction } from '@/components/chat-extraction';
import { EmptyState } from '@/components/empty-state';
import { ApiKeyWizard } from '@/components/api-key-wizard';
import { ReviewReminder } from '@/components/review-reminder';
import { LearningStats } from '@/components/learning-stats';
import { ConceptMastery } from '@/components/concept-mastery';
import { ContinueLearning } from '@/components/continue-learning';

import { useProjects } from '@/lib/hooks/use-projects';
import { useHistory } from '@/lib/hooks/use-history';
import { useBatchDelete } from '@/lib/hooks/use-batch-delete';
import { useMaintenance } from '@/lib/hooks/use-maintenance';
import { useWizard } from '@/lib/hooks/use-wizard';
import { useManualInput } from '@/lib/hooks/use-manual-input';
import { useBackupRestore } from '@/lib/hooks/use-backup-restore';

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [activeChatVideo, setActiveChatVideo] = useState<{ id: number; title: string } | null>(null);

  // Projects
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    loadProjects,
    createProject,
    moveVideoToProject: moveVideoToProjectHook,
  } = useProjects();

  // History
  const {
    history,
    setHistory,
    loadHistory,
    deleteVideo,
    startChatExtraction,
  } = useHistory(setActiveChatVideo);

  // Batch delete
  const {
    batchMode,
    setBatchMode,
    selectedIds,
    setSelectedIds,
    showBatchDeleteConfirm,
    setShowBatchDeleteConfirm,
    toggleSelect,
    selectAllVisible,
    clearSelection,
    batchDelete,
  } = useBatchDelete(loadHistory, loadProjects);

  // Maintenance
  const {
    showMaintenance,
    setShowMaintenance,
    maintenanceInfo,
    maintenanceLoading,
    loadMaintenanceInfo,
    runMaintenance,
  } = useMaintenance();

  // Wizard
  const {
    showWizard,
    setShowWizard,
    wizardMode,
    setWizardMode,
    checkFirstRun,
  } = useWizard();

  // Manual input
  const {
    showManual,
    setShowManual,
    manualTitle,
    setManualTitle,
    manualSubtitle,
    setManualSubtitle,
    handleManualSubmit,
  } = useManualInput(loadHistory, setActiveChatVideo, setLoading, setStep, setError);

  // Backup / Restore
  const {
    handleBackup,
    handleRestore,
  } = useBackupRestore(loadHistory);

  // Local project form state
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [movingVideoId, setMovingVideoId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkFirstRun();
      loadHistory();
      loadProjects();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Handle videoId from query params (navigated from graph double-click)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const videoId = params.get('videoId');
    if (!videoId || history.length === 0) return;

    const id = Number(videoId);
    const video = history.find((h) => h.id === id);
    if (!video) return;

    setActiveChatVideo({ id: video.id, title: video.title });
    window.history.replaceState({}, '', window.location.pathname);
  }, [history]);

  const visibleHistory = activeProjectId
    ? history.filter((h) => h.project_id === activeProjectId)
    : history.slice(0, 5);

  async function handleCreateProject() {
    if (!projectName.trim()) return;
    const ok = await createProject(projectName, projectDesc);
    if (ok) {
      setProjectName('');
      setProjectDesc('');
      setShowProjectForm(false);
    }
  }

  async function handleMoveVideoToProject(videoId: number, projectId: number | null) {
    const ok = await moveVideoToProjectHook(videoId, projectId);
    if (ok) {
      await loadHistory();
      await loadProjects();
      setMovingVideoId(null);
    }
  }

  function formatBytes(bytes: number) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  async function handleSubmit(url: string) {
    setError('');
    setShowManual(false);
    setLoading(true);
    setStep(0);

    try {
      setStep(0);
      const sessdata = localStorage.getItem('bilibili_sessdata') || '';
      const extractRes = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, sessdata }),
      });
      const extractData = await extractRes.json();
      if (!extractRes.ok) {
        throw new Error(extractData.error || '提取字幕失败');
      }
      setStep(1);

      if (extractData.existing) {
        if (extractData.mode === 'chat') {
          setLoading(false);
          setActiveChatVideo({ id: extractData.id, title: extractData.title || '未命名视频' });
          loadHistory();
          return;
        }
      }

      setStep(2);
      loadHistory();
      // New videos default to chat mode
      if (extractData.id) {
        try {
          await fetch('/api/videos', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: extractData.id, mode: 'chat' }),
          });
        } catch {
          // ignore patch error
        }
        setActiveChatVideo({ id: extractData.id, title: extractData.title || '未命名视频' });
      }
    } catch (err: any) {
      setError(err?.message || '未知错误');
      // Show manual input fallback on extraction failure
      setShowManual(true);
    } finally {
      setLoading(false);
    }
  }

  const hasContent = history.length > 0;

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2 relative">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-2">
            <Brain className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">B站知识解剖室</h1>
          <p className="text-sm text-muted-foreground">
            粘贴视频链接，AI 当私教带你学
          </p>
          <div className="absolute right-0 top-0 flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-2.5 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
              title="切换主题"
            >
              <Moon className="w-5 h-5 dark:hidden" />
              <Sun className="w-5 h-5 hidden dark:block" />
            </button>
            <Link href="/graph">
              <button
                className="p-2.5 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
                title="知识星空"
              >
                <Network className="w-5 h-5" />
              </button>
            </Link>
            <button
              onClick={() => {
                setWizardMode('settings');
                setShowWizard(true);
              }}
              className="p-2.5 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
              title="设置"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Input */}
        <VideoInput onSubmit={handleSubmit} loading={loading} />

        {/* Error with manual fallback */}
        {error && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg px-4 py-3">
              <span>{error}</span>
              <button
                onClick={() => setError('')}
                className="ml-auto text-xs text-red-400 hover:text-red-600 underline"
              >
                清除
              </button>
            </div>
            {!showManual && (
              <button
                onClick={() => setShowManual(true)}
                className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 mx-auto font-medium"
              >
                <FileText className="w-4 h-4" />
                手动粘贴字幕继续
              </button>
            )}
          </div>
        )}

        {/* Manual input */}
        {showManual && (
          <div className="w-full max-w-2xl mx-auto space-y-3 border rounded-xl p-5 bg-card">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">手动输入字幕</span>
              <button
                onClick={() => setShowManual(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                取消
              </button>
            </div>
            <Input
              placeholder="视频标题"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              className="h-10"
            />
            <textarea
              placeholder="粘贴字幕内容..."
              value={manualSubtitle}
              onChange={(e) => setManualSubtitle(e.target.value)}
              rows={6}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y leading-[1.7]"
            />
            <Button
              onClick={handleManualSubmit}
              disabled={!manualTitle.trim() || !manualSubtitle.trim() || loading}
              className="w-full"
            >
              开始学习
            </Button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="py-8">
            <LoadingSteps currentStep={step} />
          </div>
        )}

        {/* Active chat */}
        {activeChatVideo && !loading && (
          <div className="pt-2">
            <ChatExtraction
              videoId={activeChatVideo.id}
              videoTitle={activeChatVideo.title}
              onBackToCard={() => setActiveChatVideo(null)}
            />
          </div>
        )}

        {/* Cold start state */}
        {!loading && !activeChatVideo && !hasContent && (
          <EmptyState onTrySample={() => {}} />
        )}

        {/* Active user state */}
        {!loading && !activeChatVideo && hasContent && (
          <div className="space-y-8">
            {/* Review reminder + stats + mastery */}
            <div className="space-y-6">
              <ReviewReminder />
              <LearningStats />
              <ContinueLearning onContinue={(id, title) => {
                setActiveChatVideo({ id, title });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }} />
              <ConceptMastery />
            </div>

            {/* Project board */}
            {projects.length > 0 || showProjectForm ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between"
                >
                  <h2 className="text-sm font-semibold text-foreground">学习项目</h2>
                  <button
                    onClick={() => setShowProjectForm((v) => !v)}
                    className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium"
                  >
                    {showProjectForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {showProjectForm ? '取消' : '新建项目'}
                  </button>
                </div>

                {showProjectForm && (
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="项目名称，如：抖音选品"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="h-9 text-sm flex-1"
                    />
                    <Button size="sm" onClick={handleCreateProject} disabled={!projectName.trim()}>
                      创建
                    </Button>
                  </div>
                )}

                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    onClick={() => setActiveProjectId(null)}
                    className={`shrink-0 px-3 py-2 rounded-lg border text-left transition-colors ${
                      activeProjectId === null
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-input bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span className="text-sm font-medium">全部</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{history.length} 个视频</div>
                  </button>

                  {projects.map((p) => {
                    const pct = p.conceptCount > 0 ? Math.round((p.masteredCount / p.conceptCount) * 100) : 0;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setActiveProjectId(activeProjectId === p.id ? null : p.id)}
                        className={`shrink-0 w-40 px-3 py-2 rounded-lg border text-left transition-colors ${
                          activeProjectId === p.id
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-input bg-card hover:bg-muted/50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Folder className="w-3.5 h-3.5" />
                          <span className="text-sm font-medium truncate">{p.name}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {p.videoCount} 视频 · {p.conceptCount} 概念
                        </div>
                        <div className="mt-1.5 h-1 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">掌握度 {pct}%</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Recent learning */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  {activeProjectId ? (
                    <span className="flex items-center gap-1.5">
                      <Folder className="w-3.5 h-3.5 text-primary" />
                      {projects.find((p) => p.id === activeProjectId)?.name || '项目'}
                    </span>
                  ) : (
                    '最近学习'
                  )}
                </h2>
                <div className="flex items-center gap-2">
                  {batchMode ? (
                    <>
                      <button
                        onClick={() => selectAllVisible(visibleHistory.map((h) => h.id))}
                        className="text-xs text-primary hover:text-primary/80 font-medium"
                      >
                        全选
                      </button>
                      <button
                        onClick={clearSelection}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        取消选择
                      </button>
                      <button
                        onClick={() => {
                          setBatchMode(false);
                          setSelectedIds(new Set());
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        退出管理
                      </button>
                    </>
                  ) : (
                    <>
                      {activeProjectId && (
                        <button
                          onClick={() => setActiveProjectId(null)}
                          className="text-xs text-muted-foreground hover:text-foreground"
                        >
                          查看全部
                        </button>
                      )}
                      <button
                        onClick={() => setBatchMode(true)}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        批量管理
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                {visibleHistory.map((h) => (
                  <div
                    key={h.id}
                    className={`group flex items-center gap-3 p-4 rounded-xl border bg-card transition-colors relative ${
                      batchMode ? '' : 'hover:bg-accent/50 cursor-pointer'
                    }`}
                    onClick={() => {
                      if (batchMode) {
                        toggleSelect(h.id);
                        return;
                      }
                      setActiveChatVideo({ id: h.id, title: h.title });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {batchMode && (
                      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        {selectedIds.has(h.id) ? (
                          <CheckSquare className="w-4 h-4 text-primary" />
                        ) : (
                          <Square className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">{h.title}</span>
                        {typeof h.feynman_score === 'number' && h.feynman_score >= 0 && (
                          <span className={`shrink-0 text-xs px-1.5 py-0.5 rounded font-medium ${
                            h.feynman_score >= 60
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                          }`}>
                            <Star className="w-3 h-3 inline-block mr-0.5" />
                            {h.feynman_score}
                          </span>
                        )}
                        {h.project_name && (
                          <span className="shrink-0 text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {h.project_name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(h.created_at).toLocaleDateString()} · {h.mode === 'chat' ? '对话模式' : '卡片模式'}
                      </p>
                    </div>
                    {!batchMode && (
                      <>
                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setMovingVideoId(movingVideoId === h.id ? null : h.id);
                              }}
                              className="p-2 text-muted-foreground hover:text-primary transition-colors rounded-lg hover:bg-muted"
                              title="移动到项目"
                            >
                              <FolderInput className="w-4 h-4" />
                            </button>
                            {movingVideoId === h.id && (
                              <div className="absolute right-0 top-full mt-1 w-40 bg-background border rounded-lg shadow-lg z-10 py-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveVideoToProject(h.id, null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors"
                                >
                                  移出项目
                                </button>
                                {projects.map((p) => (
                                  <button
                                    key={p.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMoveVideoToProject(h.id, p.id);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors"
                                  >
                                    移动到 {p.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startChatExtraction(h.id, h.title);
                              setActiveChatVideo({ id: h.id, title: h.title });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="p-2 text-muted-foreground hover:text-primary transition-colors rounded-lg hover:bg-muted"
                            title="重新学习"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteVideo(h.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* Batch action bar */}
              {batchMode && selectedIds.size > 0 && (
                <div className="sticky bottom-4 bg-background border rounded-xl shadow-lg p-3 flex items-center justify-between z-20">
                  <span className="text-sm text-muted-foreground">
                    已选择 <span className="font-medium text-foreground">{selectedIds.size}</span> 项
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedIds(new Set())}
                    >
                      取消选择
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowBatchDeleteConfirm(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      删除选中
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Full history */}
            {history.length > 5 && (
              <div className="pt-4 border-t space-y-3">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => router.push('/?history=1')}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <History className="w-4 h-4" />
                    查看全部 {history.length} 条记录
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleBackup}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted transition-colors"
                      title="导出备份"
                    >
                      <Download className="w-3.5 h-3.5" />
                      导出
                    </button>
                    <label className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted transition-colors cursor-pointer"
                      title="导入备份"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      导入
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleRestore(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Data maintenance */}
            <div className="pt-4 border-t">
              <button
                onClick={() => {
                  setShowMaintenance(true);
                  loadMaintenanceInfo();
                }}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <Database className="w-4 h-4" />
                数据维护
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Batch delete confirmation */}
      {showBatchDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
          onClick={() => setShowBatchDeleteConfirm(false)}
        >
          <div className="bg-background border rounded-xl p-6 max-w-sm w-full space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold">确认删除</h3>
            <p className="text-sm text-muted-foreground">
              即将删除 <span className="font-medium text-foreground">{selectedIds.size}</span> 个视频及其所有对话、概念关联。此操作不可恢复。
            </p>
            <div className="flex items-center gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowBatchDeleteConfirm(false)}>
                取消
              </Button>
              <Button variant="destructive" onClick={batchDelete}>
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                确认删除
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Maintenance modal */}
      {showMaintenance && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
          onClick={() => setShowMaintenance(false)}
        >
          <div className="bg-background border rounded-xl p-6 max-w-sm w-full space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Wrench className="w-5 h-5 text-primary" />
                数据维护
              </h3>
              <button
                onClick={() => setShowMaintenance(false)}
                className="p-1 rounded-md hover:bg-muted"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {maintenanceInfo ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <div className="text-lg font-semibold">{formatBytes(maintenanceInfo.dbSize)}</div>
                    <div className="text-xs text-muted-foreground">数据库大小</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <div className="text-lg font-semibold">{maintenanceInfo.totalVideos}</div>
                    <div className="text-xs text-muted-foreground">视频总数</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <div className="text-lg font-semibold">{maintenanceInfo.totalConcepts}</div>
                    <div className="text-xs text-muted-foreground">概念总数</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <div className="text-lg font-semibold text-amber-600">{maintenanceInfo.orphanConcepts}</div>
                    <div className="text-xs text-muted-foreground">孤立概念</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    disabled={maintenanceLoading || maintenanceInfo.orphanConcepts === 0}
                    onClick={() => runMaintenance('orphan-concepts')}
                  >
                    <Trash2 className="w-4 h-4 mr-2 text-muted-foreground" />
                    清理孤立概念
                    {maintenanceInfo.orphanConcepts > 0 && (
                      <span className="ml-auto text-xs text-amber-600">可清理 {maintenanceInfo.orphanConcepts} 个</span>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    disabled={maintenanceLoading}
                    onClick={() => runMaintenance('vacuum')}
                  >
                    <Database className="w-4 h-4 mr-2 text-muted-foreground" />
                    压缩数据库
                    <span className="ml-auto text-xs text-muted-foreground">VACUUM</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">加载中...</div>
            )}
          </div>
        </div>
      )}

      <ApiKeyWizard open={showWizard} onComplete={() => setShowWizard(false)} mode={wizardMode} />
    </main>
  );
}
