export const CONVERSATION_SUMMARY_PROMPT = `请总结以下对话的核心教学进展。用于AI后续快速了解已讲过的内容，不需要细节，只需要关键进展。

要求：
1. 列出已经讲解过的核心知识点（3-5条）
2. 记录学生表现出的理解水平（哪里懂、哪里还有疑问）
3. 如果对话自然收尾，标记为 "已完成"；否则标记为 "进行中"
4. 控制在200字以内

输出格式（严格JSON）：
{
  "summary": "已讲解核心要点和学生理解状态的文本摘要",
  "teaching_state": "teaching" | "wrapping_up" | "completed"
}

【已有历史摘要】
{{existingSummary}}

【新增对话】
{{newConversation}}
`;
