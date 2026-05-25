# bilibili-knowledge-base

## 项目目标

将B站知识类/教程类长视频转化为**个人知识宇宙**——不是生成摘要，而是让AI当私教，通过"诊断-对话-验证-记忆"形成认知闭环。

核心能力：
- 粘贴B站链接，自动提取字幕
- **智能章节划分**：AI 自动将长视频划分为 3-5 个逻辑章节（知识单元）
- **30秒鸟瞰**：AI 用3-5句话+1个类比给出视频全局摘要，让完全没看过视频的用户先看到森林再选树
- **章节导航式诊断**：用户选择最想了解的章节作为学习起点
- **三种学习模式**：零基础模式（逐步引导）/ 复习模式（要点清单→标记已知未知→精准补漏）/ 深化模式（进阶话题+边缘案例+误区）
- **对话式萃取**：围绕选定章节进行个性化多轮对话教学 → 用户可随时追问、要求举例、要求简化
- **`/延伸` 命令**：对话中一键切换为延伸模式，AI 跳出字幕限制，引入外部知识进行纵向深入
- **AI 自动收尾**：当章节内容讲解完毕，AI 输出 `[[STATE:wrapping_up]]` 标记，引导用户进入费曼挑战
- **费曼挑战**：对话结束后强制一句话输出核心概念，AI 评估理解度（0-100分）
- **概念原子化**：从对话历史中自动提取核心概念节点和关系，写入动态概念库
- **概念延伸阅读**：知识星空图中任一概念可一键生成延伸阅读（最新进展、相关理论、推荐阅读、常见误区）
- **跨视频知识关联**：学习新视频时自动检测与已学视频的概念重叠，提示"你之前学过的 XX 是这个概念的基础"
- **知识星空图**：基于 `concept_nodes` + `concept_relations` 实时渲染力导向图，支持搜索、跨视频关联高亮
- **SRS间隔重复**：基于简化SM-2算法，自动生成复习卡片，支持闪卡式复习
- 手动粘贴字幕作为提取失败的逃生舱
- 历史记录查看、备份/恢复、聊天记录Markdown导出

核心原则：**从"系统生成报告"转为"AI当私教，学习-提取-验证形成闭环"。**

## 技术栈

- **前端：** Next.js 16.2.6（App Router）+ React 19 + Tailwind CSS v4 + shadcn/ui
- **后端：** Next.js API Routes（`app/api/*`）
- **数据库：** SQLite（`@libsql/client` 纯 JS 驱动，零原生编译）
- **LLM：** 完全自定义 OpenAI-compatible 模型（用户自填 baseUrl + model + apiKey），支持保存多配置并切换。用户主要使用 **deepseek-v4-flash / deepseek-v4-pro**
- **图渲染：** d3-force（力导向图）+ Canvas 2D 渲染
- **Markdown：** remark-gfm（GitHub Flavored Markdown）
- **字幕提取：** 直接调用 B站内部 API（`api.bilibili.com/x/web-interface/view` + `x/player/wbi/v2`），axios 请求
- **部署：** 本地运行（`npm run dev`）

## 关键决策

1. **对话式萃取替代11维卡片。** 用户反馈11维卡片"复杂凌乱"，选择对话式萃取作为新方向。AI以私教身份与用户对话，章节选择→个性化回复→可追问→历史保存。
2. **多配置自定义模型管理。** 完全废弃内置 DeepSeek/Claude 预设，改为用户自定义任意 OpenAI-compatible 端点。可保存多个配置，带自定义名称，一键切换。配置存 `localStorage`（`llm_configs` + `llm_active_config_id`）。向后兼容：检测到旧格式自动迁移。
3. **概念原子化+动态图谱。** 不依赖固定的 `anatomy_json` 概念地图，而是从对话历史中由LLM动态提取 `concept_nodes` + `concept_relations`，知识星空图从动态概念库实时渲染。
4. **SRS间隔重复。** 对话结束后自动为每个新概念创建复习卡片，使用简化SM-2算法（0-5分评级），支持`/reviews`闪卡复习。
5. **流式传输策略。** 用户自定义LLM端点可能不支持SSE。Wizard新增"不支持流式输出"复选框。`/api/chat`检测该配置：支持SSE则返回 `text/event-stream`，不支持则返回JSON fallback。前端统一用 `ReadableStream` 解析。
6. **分层上下文 + 章节范围教学（替代全字幕截断）。** 不再一次性加载整视频字幕，而是：① 视频分段为章节 → ② 用户选择章节 → ③ 对话只加载该章节字幕（通常 3000-6000 字）。对话历史也只保留最近 2 轮完整对话 + `conversation_summaries` 增量摘要。token 用量降低约 80%。
7. **AI 状态标记机制。** Chat Prompt 要求 AI 在合适时机输出 `[[STATE:wrapping_up]]` 或 `[[STATE:checking_understanding]]`。服务端自动剥离标记后入库，前端据此提示用户结束学习或确认理解。
8. **DeepSeek 前缀缓存适配。** 分层上下文架构天然适配 DeepSeek 的自动前缀缓存：固定 system prompt（含章节字幕，通常 4500-9000 tokens，远超 1024 tokens 可靠命中阈值）作为稳定前缀，动态对话内容作为后缀。预估输入 token 成本降低 50-90%。
9. **SQLite优先。** 单文件数据库，降低非程序员运维负担。
10. **B站提取失败有逃生舱。** 反爬或 SESSDATA 过期时，降级为手动粘贴字幕。
11. **向量搜索暂不引入。** 当前用 LLM 长上下文直接处理，笔记量超出上下文窗口后再评估 RAG。
12. **30秒鸟瞰 + 三种学习模式。** 在章节选择前增加全局摘要（3-5句话+类比），让零基础用户先看到森林。章节选择后提供零基础/复习/深化三种模式切换，覆盖"完全没看过/粗略看过/认真看完"三种场景。
13. **设计系统：Scholar's Study（学者的书房）。** 暖白底色 + 深琥珀强调色 + 低饱和蓝节点色，追求温暖克制的教学氛围。详见 `DESIGN.md`。

## 数据模型

### localStorage

| Key | 类型 | 说明 |
|-----|------|------|
| `llm_configs` | `LlmConfig[]` | 模型配置数组，每项含 `id, name, baseUrl, model, apiKey` |
| `llm_active_config_id` | `string` | 当前激活配置的 id |
| `bilibili_sessdata` | `string` | B站 SESSDATA Cookie，可选 |
| `llm_disable_stream` | `'true' \| null` | 是否禁用流式输出 |
| `theme` | `'light' \| 'dark'` | 主题偏好 |

### SQLite (`data-v2.sqlite`)

```sql
CREATE TABLE videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bvid TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  duration INTEGER DEFAULT 0,
  anatomy_json TEXT,
  mode TEXT DEFAULT 'legacy',  -- 'legacy' | 'chat'
  chat_summary TEXT,
  feynman_score INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system', 'diagnostic')),
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_conversations_video_id ON conversations(video_id);

-- 视频章节划分（长视频教学用）
CREATE TABLE video_segments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER NOT NULL,
  segment_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  start_char INTEGER NOT NULL,
  end_char INTEGER NOT NULL,
  core_concepts TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(video_id, segment_index)
);
CREATE INDEX idx_video_segments_video ON video_segments(video_id);

-- 对话增量摘要（token 优化）
CREATE TABLE conversation_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  teaching_state TEXT DEFAULT 'teaching',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE concept_nodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL UNIQUE,
  description TEXT,
  first_seen_video_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE concept_video_links (
  concept_id INTEGER NOT NULL,
  video_id INTEGER NOT NULL,
  extracted_from TEXT DEFAULT 'chat_extraction',
  PRIMARY KEY (concept_id, video_id)
);

CREATE TABLE concept_relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_concept_id INTEGER NOT NULL,
  target_concept_id INTEGER NOT NULL,
  relation_type TEXT DEFAULT 'related',
  video_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE review_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  concept_id INTEGER NOT NULL UNIQUE,
  concept_label TEXT NOT NULL,
  concept_description TEXT,
  ease_factor REAL DEFAULT 2.5,
  interval_days INTEGER DEFAULT 0,
  repetitions INTEGER DEFAULT 0,
  next_review_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_review_cards_next_review ON review_cards(next_review_at);

CREATE TABLE review_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 0 AND 5),
  reviewed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## API Routes

| 路由 | 方法 | 功能 |
|------|------|------|
| `/api/extract` | POST | 提取 B站视频字幕（需 `url` + 可选 `sessdata`） |
| `/api/manual` | POST | 手动保存字幕（需 `title` + `subtitle`） |
| `/api/analyze` | POST | LLM 分析生成解剖图（旧版卡片模式） |
| `/api/videos` | GET / PATCH / DELETE | 历史记录查询 / 更新模式 / 删除 |
| `/api/segments` | POST / GET | 视频章节划分（生成/查询章节） |
| `/api/birdseye` | POST | 生成 30 秒鸟瞰摘要（需 `videoId`） |
| `/api/diagnostic` | POST | 返回视频章节列表供用户选择学习起点（需 `videoId`） |
| `/api/chat` | POST | 流式对话（SSE或JSON fallback）。请求体含 `videoId, message, chapterIndex, learningMode`。支持分层上下文与状态标记检测。 |
| `/api/conversations` | GET / POST | 按 video_id 查询/追加对话历史 |
| `/api/extract-concepts` | POST | 从对话历史提取概念节点和关系 |
| `/api/feynman` | POST | 费曼评估（需 `videoId` + `userExplanation`） |
| `/api/summarize` | POST | 对话结束后生成摘要 |
| `/api/graph-data` | GET | 旧版图数据（从 `anatomy_json` 提取） |
| `/api/graph-data-v2` | GET | 新版图数据（从 `concept_nodes` + `concept_relations`） |
| `/api/concepts/[id]` | PATCH / DELETE | 概念编辑/删除 |
| `/api/concepts/extend` | POST | 概念延伸阅读生成（需 `label` + `description`） |
| `/api/videos/[id]/related-concepts` | GET | 跨视频概念关联查询（返回该视频与其他视频重叠的概念） |
| `/api/reviews/today` | GET | 获取今日到期复习卡片 |
| `/api/reviews/submit` | POST | 提交复习评级 |
| `/api/reviews/stats` | GET | 复习统计 |
| `/api/stats` | GET | 学习统计面板数据 |
| `/api/streak` | GET | 连续学习天数 |
| `/api/mastery` | GET | 概念掌握度数据（基于 SRS 复习记录计算） |
| `/api/continue-learning` | GET | 获取最近未完成的对话视频（用于主页继续学习入口） |
| `/api/maintenance` | POST | 数据库维护（VACUUM + 清理孤立概念） |
| `/api/backup` | GET | 导出所有数据（含SRS） |
| `/api/restore` | POST | 导入备份数据 |

## 目录结构

```
bilibili-knowledge-base/
  CLAUDE.md              # 项目说明与决策记录（本文件）
  DESIGN.md              # 设计系统文档（颜色、字体、组件规范）
  README.md              # 安装与运行指南
  TODOS.md               # 任务清单
  AGENTS.md              # Agent 规则
  docs/
    design-20260513.md   # 原始设计文档
  app/
    page.tsx             # 主页面（视频输入、学习统计、复习提醒、历史记录）
    layout.tsx           # 根布局（ThemeProvider + Toaster）
    globals.css          # 全局样式 + 深色模式 token
    reviews/page.tsx     # 闪卡复习页面
    graph/page.tsx       # 知识星空图页面
    api/
      extract/route.ts           # B站字幕提取
      manual/route.ts            # 手动字幕保存
      analyze/route.ts           # LLM 分析（旧版卡片）
      videos/route.ts            # 历史记录 CRUD
      segments/route.ts          # 视频章节划分
      birdseye/route.ts          # 30秒鸟瞰摘要
      chat/route.ts              # 流式对话（分层上下文 + 状态标记 + 学习模式）
      conversations/route.ts     # 对话历史
      diagnostic/route.ts        # 章节导航诊断（返回章节列表）
      extract-concepts/route.ts  # 概念提取
      feynman/route.ts           # 费曼评估
      summarize/route.ts         # 对话摘要
      graph-data/route.ts        # 旧版图数据
      graph-data-v2/route.ts     # 新版图数据
      concepts/[id]/route.ts     # 概念编辑/删除
      concepts/extend/route.ts   # 概念延伸阅读生成
      videos/[id]/related-concepts/route.ts # 跨视频概念关联
      reviews/today/route.ts     # 今日复习卡片
      reviews/submit/route.ts    # 提交复习评级
      reviews/stats/route.ts     # 复习统计
      stats/route.ts             # 学习统计
      streak/route.ts            # 连续学习天数
      mastery/route.ts           # 概念掌握度数据
      continue-learning/route.ts # 最近未完成的对话视频
      maintenance/route.ts       # 数据库维护
      backup/route.ts            # 数据备份
      restore/route.ts           # 数据恢复
  components/
    api-key-wizard.tsx           # 模型配置向导
    anatomy-card.tsx             # 旧版解剖结果展示（11维）
    birdseye-panel.tsx           # 30秒鸟瞰面板
    chat-extraction.tsx          # 对话式萃取主界面（含章节导航、收尾检测）
    chat-message.tsx             # 单条消息气泡（Markdown + 代码复制）
    diagnostic-panel.tsx         # 章节导航面板（章节卡片选择）
    mode-selector.tsx            # 学习模式选择器（零基础/复习/深化）
    feynman-challenge.tsx        # 费曼挑战输入界面
    feynman-result-card.tsx      # 费曼评估结果展示
    video-input.tsx              # 视频链接输入框
    loading-steps.tsx            # 分析进度动画
    empty-state.tsx              # 空状态引导
    graph-view.tsx               # 知识星空力导向图渲染
    graph-sidebar.tsx            # 知识星空侧边栏（含概念编辑/删除）
    graph-tour.tsx               # 首次访问引导浮层
    error-boundary.tsx           # 通用错误边界
    review-card.tsx              # 闪卡组件
    review-dashboard.tsx         # 复习仪表盘入口
    review-reminder.tsx          # 复习提醒横幅
    learning-stats.tsx           # 学习统计面板
    concept-mastery.tsx          # 概念掌握度可视化面板
    continue-learning.tsx        # 主页继续学习入口卡片
    theme-provider.tsx           # 深色模式Provider
  lib/
    db.ts                        # SQLite 数据库入口（getDb + initDb + 各域 re-export）
    db-video.ts                  # 视频表操作
    db-chat.ts                   # 对话历史 + 视频章节 + 对话摘要
    db-concept.ts                # 概念节点与关系操作
    db-srs.ts                    # 复习卡片与 SRS 操作
    db-project.ts                # 项目与视频-项目关联操作
    hooks/                       # React Hooks（use-history、use-batch-delete 等）
    srs/sm2.ts                   # 简化SM-2间隔重复算法
    bilibili.ts                  # B站 API 封装（含 BV/AV/b23.tv 解析）
    extract-json.ts              # 鲁棒 JSON 提取（花括号深度匹配）
    types/index.ts               # TypeScript 类型定义
    types/srs.ts                 # SRS 类型定义
    prompts/anatomy.ts           # 旧版教学型 Prompt
    prompts/diagnostic.ts        # 诊断问题生成 Prompt（已废弃，章节导航替代）
    prompts/segmentation.ts      # 视频章节划分 Prompt
    prompts/birdseye.ts          # 30秒鸟瞰摘要 Prompt
    prompts/chat-tutor.ts        # 对话式教学 Prompt（含状态标记规则 + 学习模式占位）
    prompts/conversation-summary.ts # 增量对话摘要 Prompt
    prompts/feynman.ts           # 费曼评估 Prompt
    prompts/concept-extraction.ts # 概念提取 Prompt
    graph-data.ts                # 旧版图数据构建
    graph-data-v2.ts             # 新版图数据构建
  scripts/                       # 测试与截图脚本
  output/                        # 截图、测试报告
```

## 清理规则

- `output/` 中超过30天未使用的临时文件，删除前确认
- 已废弃的版本定期归档到 `archive/`
