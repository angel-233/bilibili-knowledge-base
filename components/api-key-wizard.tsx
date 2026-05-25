'use client';

import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  Check,
  Cookie,
  Key,
  Eye,
  EyeOff,
  Brain,
  Link2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface LlmConfig {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  contextLength?: string;
}

interface ApiKeyWizardProps {
  open: boolean;
  onComplete: () => void;
  mode?: 'first-run' | 'settings';
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

function migrateOldConfig() {
  if (typeof window === 'undefined') return;
  const oldKey = localStorage.getItem('llm_api_key');
  if (!oldKey) return;

  const oldProvider = localStorage.getItem('llm_provider') || 'custom';
  const oldModel = localStorage.getItem('llm_model') || '';
  const oldBaseUrl = localStorage.getItem('llm_base_url') || '';

  const config: LlmConfig = {
    id: generateId(),
    name: oldProvider === 'custom' ? '自定义模型' : `${oldProvider} (${oldModel || '默认'})`,
    baseUrl: oldBaseUrl,
    model: oldModel,
    apiKey: oldKey,
  };

  localStorage.setItem('llm_configs', JSON.stringify([config]));
  localStorage.setItem('llm_active_config_id', config.id);

  localStorage.removeItem('llm_provider');
  localStorage.removeItem('llm_api_key');
  localStorage.removeItem('llm_model');
  localStorage.removeItem('llm_base_url');
}

function loadConfigs(): { configs: LlmConfig[]; activeId: string | null } {
  migrateOldConfig();
  const raw = localStorage.getItem('llm_configs');
  const configs = raw ? JSON.parse(raw) : [];
  const activeId = localStorage.getItem('llm_active_config_id');
  return { configs, activeId };
}

function saveConfigs(configs: LlmConfig[], activeId: string | null) {
  localStorage.setItem('llm_configs', JSON.stringify(configs));
  if (activeId) {
    localStorage.setItem('llm_active_config_id', activeId);
  } else {
    localStorage.removeItem('llm_active_config_id');
  }
}

export function ApiKeyWizard({ open, onComplete, mode = 'first-run' }: ApiKeyWizardProps) {
  const [step, setStep] = useState(mode === 'settings' ? 1 : 0);
  const [subView, setSubView] = useState<'list' | 'form'>('list');
  const [configs, setConfigs] = useState<LlmConfig[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', baseUrl: '', model: '', apiKey: '', contextLength: '128000' });
  const [disableStream, setDisableStream] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [sessdata, setSessdata] = useState('');
  const [showSessdata, setShowSessdata] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(mode === 'settings' ? 1 : 0);
      setSubView('list');
      const { configs: c, activeId: a } = loadConfigs();
      setConfigs(c);
      setActiveId(a);
      const s =
        typeof window !== 'undefined' ? localStorage.getItem('bilibili_sessdata') || '' : '';
      setSessdata(s);
      const ds = typeof window !== 'undefined' ? localStorage.getItem('llm_disable_stream') === 'true' : false;
      setDisableStream(ds);
    }
  }, [open, mode]);

  const handleSelect = (id: string) => {
    setActiveId(id);
  };

  const handleDelete = (id: string) => {
    const next = configs.filter((c) => c.id !== id);
    setConfigs(next);
    const nextActive = activeId === id ? next[0]?.id || null : activeId;
    setActiveId(nextActive);
    saveConfigs(next, nextActive);
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({ name: '', baseUrl: '', model: '', apiKey: '', contextLength: '128000' });
    setShowKey(false);
    setSubView('form');
  };

  const handleEdit = (config: LlmConfig) => {
    setEditingId(config.id);
    setFormData({
      name: config.name,
      baseUrl: config.baseUrl,
      model: config.model,
      apiKey: config.apiKey,
      contextLength: config.contextLength || '128000',
    });
    setShowKey(false);
    setSubView('form');
  };

  const handleSaveForm = () => {
    if (
      !formData.name.trim() ||
      !formData.baseUrl.trim() ||
      !formData.model.trim() ||
      !formData.apiKey.trim()
    ) {
      return;
    }

    let nextConfigs: LlmConfig[];
    let nextActiveId = activeId;

    const payload: LlmConfig = {
      id: editingId || generateId(),
      name: formData.name.trim(),
      baseUrl: formData.baseUrl.trim(),
      model: formData.model.trim(),
      apiKey: formData.apiKey.trim(),
      contextLength: formData.contextLength.trim() || '128000',
    };

    if (editingId) {
      nextConfigs = configs.map((c) => (c.id === editingId ? payload : c));
    } else {
      nextConfigs = [...configs, payload];
      if (!nextActiveId) {
        nextActiveId = payload.id;
      }
    }

    setConfigs(nextConfigs);
    setActiveId(nextActiveId);
    saveConfigs(nextConfigs, nextActiveId);
    setSubView('list');
  };

  const canProceed = () => {
    return configs.length > 0 && activeId && configs.find((c) => c.id === activeId);
  };

  const saveAll = () => {
    saveConfigs(configs, activeId);
    if (sessdata.trim()) {
      localStorage.setItem('bilibili_sessdata', sessdata.trim());
    } else {
      localStorage.removeItem('bilibili_sessdata');
    }
    localStorage.setItem('llm_disable_stream', disableStream ? 'true' : 'false');
    onComplete();
  };

  const title =
    step === 0
      ? '欢迎使用 B站知识解剖室'
      : step === 1
        ? subView === 'list'
          ? 'AI 模型配置'
          : editingId
            ? '编辑模型'
            : '添加模型'
        : '配置 B站登录（可选）';

  const description =
    step === 0
      ? '这是一个将 B站知识视频转化为结构化笔记的工具。你需要先配置一个 AI 模型才能使用分析功能。'
      : step === 1
        ? subView === 'list'
          ? '添加并管理你的模型配置，选中一个作为当前使用。'
          : '填写模型连接信息，所有字段必填。'
        : '如果你有 B站账号，配置 SESSDATA 可以大幅提升字幕提取成功率。没有也可以跳过，使用手动粘贴字幕。';

  const renderContent = () => {
    if (step === 0) {
      return (
        <div className="space-y-3">
          <Button onClick={() => setStep(1)} className="w-full">
            配置模型
          </Button>
          <Button onClick={() => onComplete()} variant="outline" className="w-full">
            先看示例，稍后配置
          </Button>
        </div>
      );
    }

    if (step === 1) {
      if (subView === 'list') {
        return (
          <div className="space-y-4">
            {configs.length === 0 ? (
              <div className="text-center py-6 space-y-3">
                <p className="text-sm text-muted-foreground">还没有模型配置</p>
                <Button onClick={handleAdd} variant="outline" className="w-full">
                  <Plus className="w-4 h-4 mr-1.5" />
                  添加第一个模型
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {configs.map((config) => (
                  <div
                    key={config.id}
                    onClick={() => handleSelect(config.id)}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      activeId === config.id
                        ? 'border-primary bg-primary/5'
                        : 'border-input hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        {activeId === config.id && (
                          <Check className="w-4 h-4 text-primary shrink-0" />
                        )}
                        <span className="text-sm font-medium truncate">{config.name}</span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(config);
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(config.id);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate pl-6">
                      {config.model}
                    </p>
                  </div>
                ))}
                <Button onClick={handleAdd} variant="outline" className="w-full">
                  <Plus className="w-4 h-4 mr-1.5" />
                  添加模型
                </Button>
              </div>
            )}
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={disableStream}
                onChange={(e) => setDisableStream(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-muted-foreground">我的端点不支持流式输出（SSE）</span>
            </label>
            <Button onClick={() => setStep(2)} disabled={!canProceed()} className="w-full">
              下一步
            </Button>
          </div>
        );
      }

      return (
        <div className="space-y-4">
          <Button
            variant="ghost"
            onClick={() => setSubView('list')}
            className="h-auto p-0 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            返回列表
          </Button>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">配置名称</label>
              <Input
                placeholder="如：工作用-快模型"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Base URL</label>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="如 https://api.siliconflow.cn/v1"
                  value={formData.baseUrl}
                  onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Model 名称</label>
              <div className="relative">
                <Brain className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="如 deepseek-ai/DeepSeek-V3"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">API Key</label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showKey ? 'text' : 'password'}
                  placeholder="sk-..."
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  className="pl-9 pr-10"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  type="button"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">上下文长度（tokens）</label>
              <Input
                placeholder="128000"
                value={formData.contextLength}
                onChange={(e) => setFormData({ ...formData, contextLength: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">默认 128000，如遇截断可适当调小</p>
            </div>
          </div>

          <Button
            onClick={handleSaveForm}
            disabled={
              !formData.name.trim() ||
              !formData.baseUrl.trim() ||
              !formData.model.trim() ||
              !formData.apiKey.trim()
            }
            className="w-full"
          >
            保存
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="relative">
          <Cookie className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type={showSessdata ? 'text' : 'password'}
            placeholder="从浏览器 Cookie 复制 SESSDATA..."
            value={sessdata}
            onChange={(e) => setSessdata(e.target.value)}
            className="pl-9 pr-10"
          />
          <button
            onClick={() => setShowSessdata(!showSessdata)}
            className="absolute right-3 top-1/2 -translate-y-1/2"
            type="button"
          >
            {showSessdata ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          获取方式：登录 B站 → F12 打开开发者工具 → Application/应用 → Cookies →
          bilibili.com → 复制 SESSDATA 的值
        </p>
        <Button onClick={saveAll} className="w-full">
          {sessdata.trim() ? '保存并开始使用' : '跳过，开始使用'}
        </Button>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onComplete(); }}>
      <DialogContent className="sm:max-w-md" showCloseButton={true}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="pt-2">{renderContent()}</div>
      </DialogContent>
    </Dialog>
  );
}
