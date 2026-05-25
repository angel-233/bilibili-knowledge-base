export const FEYNMAN_PROMPT = `请评估以下用户对视频核心概念的理解。

【对话历史（即用户学习的视频内容）】
{{conversationHistory}}

【用户的一句话解释】
{{userExplanation}}

评估维度（每项0-25分）：
1. 准确性：是否抓住了核心含义，没有事实错误。
2. 简洁性：是否用一句话清晰表达，没有冗余。
3. 用自己的话：是否避免了原视频中的原句复述。
4. 可传授性：如果把这个解释讲给完全不懂的人，他能否获得基本理解。

输出格式（严格JSON）：
{
  "score": 85,
  "breakdown": {
    "accuracy": 25,
    "conciseness": 20,
    "originality": 25,
    "teachability": 15
  },
  "feedback": "你抓住了核心，但...",
  "isAccurate": true
}

请只返回JSON，不要包含任何其他文字或markdown代码块标记。`;
