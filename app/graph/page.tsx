'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Brain, Settings, AlertTriangle, Search, Moon, Sun, MapPin, Globe, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toggleTheme } from '@/components/theme-provider';
import { GraphView } from '@/components/graph-view';
import { GraphSidebar } from '@/components/graph-sidebar';
import { GraphTour } from '@/components/graph-tour';
import { ErrorBoundary } from '@/components/error-boundary';
import { GraphNode, GraphData } from '@/lib/graph-data';

interface VideoItem {
  id: number;
  title: string;
  hasConcepts: boolean;
}

export default function GraphPage() {
  const router = useRouter();
  const [data, setData] = useState<GraphData | null>(null);
  const [videoTitles, setVideoTitles] = useState<Record<number, string>>({});
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showColdStart, setShowColdStart] = useState(false);
  const [hasOldVideos, setHasOldVideos] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [localMode, setLocalMode] = useState(false);
  const [localDepth, setLocalDepth] = useState(2);
  const [colorMode, setColorMode] = useState<'mastery' | 'default'>('default');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/graph-data-v2');
      if (!res.ok) throw new Error('获取数据失败');
      const json = await res.json();
      const vids: VideoItem[] = json.videos || [];

      const titles: Record<number, string> = {};
      let missingCount = 0;
      for (const v of vids) {
        titles[v.id] = v.title;
        if (!v.hasConcepts) {
          missingCount++;
        }
      }
      setVideoTitles(titles);

      const dismissed = localStorage.getItem('kg_cold_start_dismissed');
      if (missingCount > 0 && !dismissed) {
        setHasOldVideos(true);
        setShowColdStart(true);
      }

      setData({ nodes: json.nodes || [], links: json.links || [] });
    } catch (err: any) {
      setError(err?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadData(), 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node);
  }, []);

  const handleNodeDoubleClick = useCallback(
    (node: GraphNode) => {
      const videoId = node.videoIds[0];
      if (videoId != null) {
        router.push(`/?videoId=${videoId}`);
      }
    },
    [router]
  );

  const handleSidebarNodeClick = useCallback(
    (nodeId: string) => {
      const node = data?.nodes.find((n) => n.id === nodeId);
      if (node) setSelectedNode(node);
    },
    [data]
  );

  const handleSidebarVideoClick = useCallback(
    (videoId: number) => {
      router.push(`/?videoId=${videoId}`);
    },
    [router]
  );

  const handleSearch = useCallback(
    (query: string) => {
      if (!data || !query.trim()) return;
      const q = query.trim().toLowerCase();
      const node = data.nodes.find((n) => n.label.toLowerCase().includes(q));
      if (node) {
        setSelectedNode(node);
      }
    },
    [data]
  );

  const dismissColdStart = () => {
    localStorage.setItem('kg_cold_start_dismissed', '1');
    setShowColdStart(false);
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-14 border-b flex items-center justify-between px-4 shrink-0 gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')} className="h-8 w-8" title="回到解剖室">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <h1 className="text-base font-semibold">知识星空</h1>
          </div>
        </div>
        <div className="flex-1 max-w-sm">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch(searchQuery);
              }}
              placeholder="搜索概念..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-input bg-transparent text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {selectedNode && (
            <div className="flex items-center gap-1 mr-2"
            >
              <Button
                variant={localMode ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setLocalMode(!localMode)}
                className="h-7 text-xs gap-1"
                title="切换本地图/全局图"
              >
                {localMode ? <MapPin className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                {localMode ? '本地图' : '全局图'}
              </Button>
              {localMode && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs">
                  <span className="text-muted-foreground">深度</span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    value={localDepth}
                    onChange={(e) => setLocalDepth(Number(e.target.value))}
                    className="w-16"
                  />
                  <span className="text-muted-foreground w-3">{localDepth}</span>
                </div>
              )}
            </div>
          )}
          <Button
            variant={colorMode === 'mastery' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setColorMode(colorMode === 'mastery' ? 'default' : 'mastery')}
            className="h-7 text-xs gap-1"
            title="切换着色模式"
          >
            <Palette className="w-3.5 h-3.5" />
            {colorMode === 'mastery' ? '掌握度' : '默认'}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-8 w-8"
            title="切换主题"
          >
            <Moon className="w-4 h-4 dark:hidden" />
            <Sun className="w-4 h-4 hidden dark:block" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/?settings=1')}
            className="h-8 w-8"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Cold start banner */}
      {showColdStart && hasOldVideos && (
        <div className="shrink-0 px-4 py-2 bg-amber-50 border-b flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>部分旧视频尚未生成概念地图，重新分析即可解锁更完整的知识网络</span>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-amber-800 hover:text-amber-900 hover:bg-amber-100" onClick={dismissColdStart}>
            知道了
          </Button>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {loading && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-sm text-muted-foreground">正在连接知识节点...</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="text-4xl mb-4">🌌</div>
            <h2 className="text-lg font-semibold mb-2">知识星空暂时无法加载</h2>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={loadData}>重试</Button>
          </div>
        )}

        {!loading && !error && data && data.nodes.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="text-5xl mb-4">✨</div>
            <h2 className="text-xl font-semibold mb-2">解剖你的第一个视频</h2>
            <p className="text-sm text-muted-foreground mb-6">知识星空将在这里生长</p>
            <Button onClick={() => router.push('/')}>回到解剖室</Button>
          </div>
        )}

        {!loading && !error && data && data.nodes.length > 0 && (
          <>
            <div className="flex-1 relative">
              <ErrorBoundary>
                <GraphView
                  nodes={data.nodes}
                  links={data.links}
                  selectedNodeId={selectedNode?.id ?? null}
                  onNodeClick={handleNodeClick}
                  onNodeDoubleClick={handleNodeDoubleClick}
                  localMode={localMode}
                  localDepth={localDepth}
                  colorMode={colorMode}
                />
              </ErrorBoundary>
              {/* Legend */}
              <div className="absolute bottom-3 left-3 bg-background/90 backdrop-blur border rounded-md px-2.5 py-1.5 shadow-sm space-y-1.5 max-w-[160px]">
                {colorMode === 'mastery' && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#9CA3AF]" />
                      <span className="text-xs text-muted-foreground">未学习</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                      <span className="text-xs text-muted-foreground">学习中</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                      <span className="text-xs text-muted-foreground">已掌握</span>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-0.5 bg-[#CBD5E1] rounded" />
                  <span className="text-xs text-muted-foreground">同视频关联</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-0.5 bg-amber-500 rounded" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #F59E0B 0, #F59E0B 4px, transparent 4px, transparent 7px)' }} />
                  <span className="text-xs text-muted-foreground">跨视频关联</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-0.5 bg-[#8B5CF6] rounded" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #8B5CF6 0, #8B5CF6 6px, transparent 6px, transparent 9px)' }} />
                  <span className="text-xs text-muted-foreground">前提依赖</span>
                </div>
              </div>
            </div>
            <aside className="w-[30%] min-w-[280px] max-w-[400px] border-l bg-surface hidden lg:block">
              <GraphSidebar
                node={selectedNode}
                links={data.links}
                allNodes={data.nodes}
                videoTitles={videoTitles}
                onClose={() => setSelectedNode(null)}
                onNodeClick={handleSidebarNodeClick}
                onVideoClick={handleSidebarVideoClick}
              />
            </aside>
          </>
        )}
      </div>

      <GraphTour />
    </div>
  );
}
