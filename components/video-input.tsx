'use client';

import { useState } from 'react';
import { Link2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface VideoInputProps {
  onSubmit: (url: string) => void;
  loading: boolean;
}

export function VideoInput({ onSubmit, loading }: VideoInputProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    setError('');
    if (!url.trim()) {
      setError('请输入 B站视频链接');
      return;
    }
    const isValid = /^(https?:\/\/)?(www\.)?(bilibili\.com|b23\.tv)/.test(url) || /^BV[0-9A-Za-z]{10}$/.test(url.trim());
    if (!isValid) {
      setError('链接格式不对，需要包含 bilibili.com、b23.tv 或纯 BV 号');
      return;
    }
    onSubmit(url.trim());
    setUrl('');
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="粘贴 B站视频链接，如 https://www.bilibili.com/video/BV1xx411c7mD"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            className="pl-9 h-11"
            disabled={loading}
          />
        </div>
        <Button onClick={handleSubmit} disabled={loading} className="h-11 px-6">
          {loading ? '处理中...' : '开始解剖'}
        </Button>
      </div>
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
