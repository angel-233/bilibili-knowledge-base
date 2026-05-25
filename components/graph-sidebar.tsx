'use client';

import { useState, useEffect } from 'react';
import { X, ExternalLink, Lightbulb, Pencil, Trash2, Check, RotateCcw, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { GraphNode, GraphLink } from '@/lib/graph-data';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface GraphSidebarProps {
  node: GraphNode | null;
  links: GraphLink[];
  allNodes: GraphNode[];
  videoTitles: Record<number, string>;
  onClose: () => void;
  onNodeClick: (nodeId: string) => void;
  onVideoClick: (videoId: number) => void;
}

export function GraphSidebar({
  node,
  links,
  allNodes,
  videoTitles,
  onClose,
  onNodeClick,
  onVideoClick,
}: GraphSidebarProps) {
  const [editing, setEditing] = useState(false);
  const [editLabel, setEditLabel] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [extendedKnowledge, setExtendedKnowledge] = useState('');
  const [extensionLoading, setExtensionLoading] = useState(false);

  if (!node) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <Lightbulb className="w-8 h-8 text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">选择一个概念节点查看详情</p>
      </div>
    );
  }

  const relatedNodeIds = new Set<string>();
  for (const link of links) {
    if (link.source === node.id) relatedNodeIds.add(link.target);
    if (link.target === node.id) relatedNodeIds.add(link.source);
  }

  const relatedNodes = allNodes.filter((n) => relatedNodeIds.has(n.id) && n.id !== node.id);

  const analogy = node.analogies.length > 0 ? node.analogies[0].text : null;
  const description = node.description || null;

  useEffect(() => {
    setExtendedKnowledge('');
  }, [node?.id]);

  const startEdit = () => {
    setEditLabel(node.label);
    setEditDescription(node.description || '');
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const saveEdit = async () => {
    if (!editLabel.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/concepts/${node.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: editLabel.trim(), description: editDescription.trim() || null }),
      });
      if (!res.ok) throw new Error('保存失败');
      node.label = editLabel.trim();
      node.description = editDescription.trim() || undefined;
      setEditing(false);
      window.location.reload();
    } catch (err) {
    console.error(err);
  } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`确定要删除概念「${node.label}」吗？关联的复习卡片也会被删除。`)) return;
    try {
      const res = await fetch(`/api/concepts/${node.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');
      window.location.reload();
    } catch (err) {
    console.error(err);
  }
  };

  const fetchExtendedKnowledge = async () => {
    setExtensionLoading(true);
    try {
      const configsRaw = localStorage.getItem('llm_configs');
      const activeId = localStorage.getItem('llm_active_config_id');
      const res = await fetch('/api/concepts/extend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(configsRaw ? { 'x-llm-config': configsRaw } : {}),
          ...(activeId ? { 'x-llm-active-id': activeId } : {}),
        },
        body: JSON.stringify({
          label: node.label,
          description: node.description || '',
        }),
      });
      if (!res.ok) throw new Error('生成失败');
      const data = await res.json();
      setExtendedKnowledge(data.extendedKnowledge || '');
    } catch {
      setExtendedKnowledge('生成延伸阅读失败，请检查模型配置。');
    } finally {
      setExtensionLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b gap-2">
        {editing ? (
          <div className="flex-1 min-w-0 space-y-2">
            <input
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              className="w-full text-sm font-medium rounded-md border border-input px-2 py-1 bg-transparent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="概念名称"
            />
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={3}
              className="w-full text-xs rounded-md border border-input px-2 py-1 bg-transparent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y"
              placeholder="概念描述（可选）"
            />
            <div className="flex items-center gap-1">
              <button
                onClick={saveEdit}
                disabled={saving}
                className="flex items-center gap-0.5 px-2 py-1 rounded-md text-xs bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                <Check className="w-3 h-3" />
                保存
              </button>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-0.5 px-2 py-1 rounded-md text-xs hover:bg-muted"
              >
                <RotateCcw className="w-3 h-3" />
                取消
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-foreground truncate pr-2">{node.label}</h2>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={startEdit}
                className="p-1.5 rounded-md hover:bg-muted transition-colors"
                title="编辑"
              >
                <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
              <button
                onClick={handleDelete}
                className="p-1.5 rounded-md hover:bg-red-50 transition-colors"
                title="删除"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-muted transition-colors"
                title="关闭"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Source videos */}
        <div className="p-4 border-b">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            来源视频
          </h3>
          <div className="space-y-2">
            {node.videoIds.map((vid) => (
              <button
                key={vid}
                onClick={() => onVideoClick(vid)}
                className="w-full text-left flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors group"
              >
                <span className="text-sm text-foreground flex-1 truncate">
                  {videoTitles[vid] || `视频 #${vid}`}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Related concepts */}
        {relatedNodes.length > 0 && (
          <div className="p-4 border-b">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
              关联概念
            </h3>
            <div className="flex flex-wrap gap-2">
              {relatedNodes.map((n) => (
                <Badge
                  key={n.id}
                  variant="secondary"
                  className="cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                  onClick={() => onNodeClick(n.id)}
                >
                  {n.label}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Description or Analogy */}
        {(analogy || description) && (
          <div className="p-4 border-b">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
              {analogy ? '概念类比' : '概念定义'}
            </h3>
            <div className="bg-muted/50 border-l-2 border-primary/30 rounded-r-md p-3">
              <p className="text-sm text-foreground/90 leading-relaxed">{analogy || description}</p>
            </div>
          </div>
        )}

        {/* Extended Knowledge */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              延伸阅读
            </h3>
            {!extendedKnowledge && (
              <button
                onClick={fetchExtendedKnowledge}
                disabled={extensionLoading}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-xs bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
              >
                <BookOpen className="w-3 h-3" />
                {extensionLoading ? '生成中...' : '生成延伸阅读'}
              </button>
            )}
          </div>
          {extendedKnowledge ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {extendedKnowledge}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground/60">
              点击上方按钮，让 AI 生成该概念的延伸阅读：最新进展、相关理论、推荐阅读和常见误区。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
