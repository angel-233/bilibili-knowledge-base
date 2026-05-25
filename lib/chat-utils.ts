import { ConversationMessage } from './types';

export const ROLE_LABEL_MAP: Record<string, string> = {
  user: '用户',
  assistant: 'AI',
  diagnostic: '诊断',
  system: '系统',
};

export function formatConversationHistory(conversations: ConversationMessage[]): string {
  return conversations
    .map((c) => `[${ROLE_LABEL_MAP[c.role] || c.role}]\n${c.content}`)
    .join('\n\n');
}
