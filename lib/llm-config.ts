import { NextRequest } from 'next/server';

export interface LlmConfig {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export function resolveLlmConfig(req: NextRequest): LlmConfig | null {
  const configsRaw = req.headers.get('x-llm-config');
  if (!configsRaw) return null;
  try {
    const configs: LlmConfig[] = JSON.parse(configsRaw);
    const activeId = req.headers.get('x-llm-active-id');
    return configs.find((c) => c.id === activeId) || configs[0] || null;
  } catch {
    return null;
  }
}

export function buildChatCompletionUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, '')}/chat/completions`;
}
