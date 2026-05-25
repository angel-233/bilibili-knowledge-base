# B站知识解剖室

将 B站知识类长视频转化为个人知识宇宙的本地工具。不是生成摘要，而是让 AI 当私教。

## 功能

- 粘贴 B站视频链接，AI 自动提取字幕
- **智能章节划分**：AI 自动将长视频划分为 3-5 个逻辑章节（知识单元）
- **30秒鸟瞰**：AI 用3-5句话+1个类比给出视频全局摘要，让你先看到森林再选树
- **章节导航式学习**：选择你最想了解的章节作为起点，AI 围绕该章节进行教学
- **三种学习模式**：零基础模式（逐步引导）/ 复习模式（要点清单→标记已知未知→精准补漏）/ 深化模式（进阶话题+边缘案例+误区）
- **对话式萃取**：AI 像私教一样逐步引导，每轮 300-500 字，带具体例子和类比
- **`/延伸` 命令**：对话中一键切换延伸模式，AI 跳出字幕限制引入外部知识进行纵向深入
- **AI 自动收尾**：当章节内容讲解完毕，AI 自动提示进入费曼挑战
- **费曼挑战**：对话结束后用一句话解释核心概念，AI 评分（0-100）并给出反馈
- **概念原子化**：从对话中自动提取核心概念和关系，生成动态知识图谱
- **概念延伸阅读**：知识星空图中任一概念可一键生成延伸阅读（最新进展、相关理论、推荐阅读、常见误区）
- **跨视频知识关联**：学习新视频时自动检测与已学视频的概念重叠，聊天界面提示关联基础
- **知识星空图**：力导向图可视化所有概念节点，支持搜索、双击跳转视频、跨视频关联边线高亮
- **SRS 间隔重复**：基于 SM-2 算法的闪卡复习系统，自动创建复习卡片
- **学习统计面板**：总视频、概念数、费曼均分、连续学习天数、复习次数
- **概念掌握度可视化**：基于 SRS 复习记录计算掌握度分数，主页展示分级分布和热力图
- **继续学习入口**：主页智能提示最近未完成的对话视频，一键回到上次章节
- **Token 优化**：分层上下文架构（章节范围 + 增量摘要 + 最近 2 轮对话），token 用量降低约 80%，天然适配 DeepSeek 前缀缓存
- 手动粘贴字幕作为提取失败的逃生舱
- 支持**多模型配置管理**：可保存多个自定义模型，按需切换
- 聊天记录 Markdown 导出、数据备份/恢复
- 深色模式支持
- 数据清理工具（VACUUM + 清理孤立概念）

## 环境要求

- Node.js 18+
- npm 或 pnpm

## 安装

```bash
npm install
```

## 运行

```bash
npm run dev
```

打开 http://localhost:3000

首次访问会弹出配置向导，要求你添加第一个 AI 模型配置。

## 首次配置

1. 在向导中添加模型：
   - **名称**：自定义，如"SiliconFlow-DeepSeek-V3"
   - **Base URL**：如 `https://api.siliconflow.cn/v1`
   - **Model**：如 `deepseek-ai/DeepSeek-V3`
   - **API Key**：你的 API Key
2. 可选：配置 B站 SESSDATA（从浏览器 Cookie 复制），可大幅提升字幕提取成功率
3. 完成后即可开始使用

## 技术栈

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui
- SQLite（`@libsql/client` 纯 JS 驱动）
- d3-force（力导向图）
- axios（B站 API 调用）

## 目录速查

| 路径 | 用途 |
|------|------|
| `app/page.tsx` | 主页面 |
| `app/reviews/page.tsx` | 闪卡复习页面 |
| `app/graph/page.tsx` | 知识星空图页面 |
| `app/api/segments/route.ts` | 视频章节划分 |
| `app/api/birdseye/route.ts` | 30秒鸟瞰摘要 |
| `app/api/diagnostic/route.ts` | 章节导航诊断（返回章节列表） |
| `app/api/chat/route.ts` | 流式对话（分层上下文 + 状态标记 + 学习模式） |
| `app/api/conversations/route.ts` | 对话历史 |
| `app/api/extract-concepts/route.ts` | 概念提取 |
| `app/api/feynman/route.ts` | 费曼评估 |
| `app/api/concepts/extend/route.ts` | 概念延伸阅读生成 |
| `app/api/videos/[id]/related-concepts/route.ts` | 跨视频概念关联查询 |
| `app/api/reviews/today/route.ts` | 今日复习卡片 |
| `app/api/mastery/route.ts` | 概念掌握度数据 |
| `app/api/continue-learning/route.ts` | 最近未完成的对话视频 |
| `lib/srs/sm2.ts` | SM-2 间隔重复算法 |
| `lib/prompts/segmentation.ts` | 视频章节划分 Prompt |
| `lib/prompts/birdseye.ts` | 30秒鸟瞰摘要 Prompt |
| `lib/prompts/chat-tutor.ts` | 对话式教学 Prompt |
| `lib/prompts/conversation-summary.ts` | 增量对话摘要 Prompt |
| `lib/extract-json.ts` | 鲁棒 JSON 提取 |
| `lib/hooks/use-history.ts` | 历史记录状态管理 Hook |
| `components/chat-extraction.tsx` | 对话式萃取界面（含章节导航） |
| `components/birdseye-panel.tsx` | 30秒鸟瞰面板 |
| `components/diagnostic-panel.tsx` | 章节导航面板 |
| `components/mode-selector.tsx` | 学习模式选择器 |
| `components/concept-mastery.tsx` | 概念掌握度可视化 |
| `components/continue-learning.tsx` | 主页继续学习入口 |
| `data-v2.sqlite` | 本地 SQLite 数据库 |
