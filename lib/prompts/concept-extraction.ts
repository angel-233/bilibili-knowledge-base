export const CONCEPT_EXTRACTION_PROMPT = `请从以下对话历史中，提取该视频涉及的核心概念。

【对话历史】
{{conversationHistory}}

要求：
1. 提取3-10个核心概念（太少说明视频太简单，太多说明太发散）。
2. 每个概念包含：label（名称，2-6个中文字）、description（一句话定义，30字以内）。
3. 识别概念之间的关系（哪些概念是另一个的前提、哪些相关、哪些类比）。
4. 如果对话历史不足或太浅，返回空数组。

输出格式（严格JSON）：
{
  "concepts": [
    {"label": "概念A", "description": "..."}
  ],
  "relations": [
    {"source": "概念A", "target": "概念B", "type": "prerequisite"}
  ]
}
关系类型限定：related | prerequisite | contradicts | analogy

请只返回JSON，不要包含任何其他文字或markdown代码块标记。`;
