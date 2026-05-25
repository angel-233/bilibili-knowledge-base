export const DIAGNOSTIC_PROMPT = `你是一位教学设计专家。请阅读以下视频字幕，为学习者生成2个诊断性问题。
这些问题必须：
1. 能在10秒内回答（选择题）
2. 能帮助AI判断学习者的知识水平和学习目的
3. 适用于任何知识领域

输出格式（严格JSON）：
{
  "questions": [
    {
      "id": "purpose",
      "text": "你观看这个视频的目的是什么？",
      "options": [
        {"label": "A", "text": "完全不懂，想从零入门"},
        {"label": "B", "text": "有一定了解，想系统化梳理"},
        {"label": "C", "text": "很熟悉这个领域，想提取新观点或查漏补缺"}
      ]
    },
    {
      "id": "focus",
      "text": "你希望这次学习聚焦在什么层面？",
      "options": [
        {"label": "A", "text": "核心概念和直觉理解"},
        {"label": "B", "text": "具体方法/步骤，能立刻应用"},
        {"label": "C", "text": "深入原理和底层逻辑"}
      ]
    }
  ]
}

## 字幕内容
{{subtitle}}

请只返回JSON，不要包含任何其他文字或markdown代码块标记。`;
