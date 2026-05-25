# TODOS

> Updated: 2026-05-14

## 已完成

### 核心对话式萃取（本轮迭代）
- [x] **对话式萃取系统** — `ChatExtraction` 三阶段状态机：诊断 → 对话 → 费曼
- [x] **诊断问题生成** — `/api/diagnostic` 基于字幕生成 2 个 MCQ 诊断问题
- [x] **流式对话 API** — `/api/chat` 支持 SSE 流式输出 + JSON fallback（适配不支持流式的端点）
- [x] **对话历史持久化** — `conversations` 表，支持刷新后恢复对话
- [x] **费曼挑战** — `/api/feynman` 一句话解释 + AI 4 维度评分（准确性/简洁性/原创性/可传授性）
- [x] **概念原子化** — `/api/extract-concepts` 从对话历史提取 `concept_nodes` + `concept_relations`
- [x] **知识星空图数据源切换** — `/api/graph-data-v2` 从动态概念库渲染，替代旧版固定 `anatomy_json`
- [x] **自动摘要生成** — `/api/summarize` 对话结束后后台生成摘要，保存到 `videos.chat_summary`
- [x] **聊天记录 Markdown 导出** — `chat-extraction.tsx` 中添加导出按钮

### SRS 间隔重复系统（本轮迭代）
- [x] **简化 SM-2 算法** — `lib/srs/sm2.ts` + Vitest 单元测试
- [x] **复习卡片表** — `review_cards` + `review_logs` 表
- [x] **自动创建复习卡片** — 概念提取成功后自动为每个新概念创建卡片
- [x] **闪卡复习页面** — `/reviews` 页面，支持翻转、4级评分（again/hard/good/easy）
- [x] **复习统计 API** — `/api/reviews/stats`
- [x] **学习 streak 追踪** — `/api/streak` 连续学习天数计算

### 体验增强（本轮迭代）
- [x] **学习统计面板** — `LearningStats` 组件，展示 6 维数据
- [x] **复习提醒横幅** — `ReviewReminder` 组件，有待复习卡片时主页顶部提醒
- [x] **概念搜索** — 知识星空图页面添加搜索框
- [x] **概念编辑/删除** — 图谱侧边栏支持内联编辑概念名称和描述
- [x] **深色模式** — `ThemeProvider` + 页面/图谱页面切换按钮
- [x] **Toast 通知** — `sonner` 替换所有 `alert()`
- [x] **代码块复制按钮** — `chat-message.tsx` 中代码块 hover 显示复制按钮
- [x] **自动滚动指示器** — 聊天界面未在底部时显示"跳到底部"按钮
- [x] **输入框自动增高** — 费曼挑战和聊天输入框根据内容自动调整高度

### 稳定性（本轮迭代）
- [x] **SSR localStorage 防护** — `page.tsx` useEffect 中加 try-catch
- [x] **消息发送竞态修复** — `chat-extraction.tsx` 中 `isSending` 拦截重复提交
- [x] **触控事件支持** — `graph-view.tsx` 添加 touchstart/move/end
- [x] **API 输入截断** — 诊断/概念提取/费曼 API 中对话历史超长时自动截断
- [x] **数据备份扩展** — 备份/恢复支持 `review_cards` + `review_logs`

### 四合一架构重构（2026-05-14）
- [x] **视频章节划分** — `video_segments` 表 + `/api/segments` + `lib/prompts/segmentation.ts`
- [x] **章节导航式诊断** — `/api/diagnostic` 返回章节列表，`DiagnosticPanel` 显示章节卡片
- [x] **分层上下文对话** — `/api/chat` 只加载当前章节字幕 + `conversation_summaries` 摘要 + 最近 2 轮对话，token 降低 ~80%
- [x] **AI 状态标记** — `[[STATE:wrapping_up]]` / `[[STATE:checking_understanding]]`，服务端剥离标记，前端引导结束学习
- [x] **对话增量摘要** — `lib/prompts/conversation-summary.ts` + 每 3 轮后台更新 `conversation_summaries`
- [x] **DeepSeek 前缀缓存适配** — 分层上下文架构天然适配 DeepSeek 硬盘缓存，system prompt（章节字幕，4500-9000 tokens）作为稳定前缀可稳定命中缓存

### P0 + P1 实施（2026-05-14）
- [x] **30秒鸟瞰** — `/api/birdseye` + `lib/prompts/birdseye.ts` + `BirdseyePanel`，章节选择前展示全局摘要
- [x] **三种学习模式** — `/api/chat` 支持 `learningMode` 参数，`ModeSelector` 组件，零基础/复习/深化三种模式切换

### 历史功能
- [x] **Prompt 预验证脚本** — 已通过 3 个真实字幕样本验证输出质量
- [x] **纯 JS 技术栈可行性验证** — `@libsql/client` + `axios` 零原生编译
- [x] **前端加载动画设计** — `LoadingSteps` 组件
- [x] **多配置模型管理** — `ApiKeyWizard` 支持完全自定义模型
- [x] **教学型 Prompt** — 11 维教学结构（旧版卡片模式保留兼容）
- [x] **AnatomyCard UI** — 支持所有新维度的条件渲染
- [x] **B站字幕提取成功率测试** — 有 SESSDATA 时对有字幕视频成功率 100%
- [x] **历史记录可点击复览** — 点击历史项可重新查看
- [x] **知识星空图** — `graph-view.tsx` + `graph-sidebar.tsx` + `app/graph/page.tsx`
- [x] **SQLite 数据备份机制** — 导出/导入 JSON
- [x] **冷启动提示** — 旧视频无概念地图时引导重新分析
- [x] **首次访问引导** — `graph-tour.tsx` 浮层引导

## 待实现

### 认知闭环缺口（基于三种场景评估，优先级从高到低）
- [x] **30秒鸟瞰** — 章节选择前，AI 用 3-5 句话 + 1 个类比给出视频全局摘要，让完全没看过视频的用户先看到森林再选树（场景 A 缺口）
- [x] **学习模式切换** — 诊断阶段增加三种模式：零基础模式（当前默认）/ 复习模式（先给要点清单→用户标记已知/未知→只讲未知）/ 深化模式（直接讨论进阶话题和边缘案例）（场景 B 缺口）
- [x] **概念节点延伸阅读** — 知识图谱中每个概念增加"超出本视频的知识点"：学术界/工业界最新进展、相关论文/书籍推荐（场景 C 缺口）
- [x] **跨视频知识关联** — 学习视频 B 时，自动检测与视频 A 已学概念的重叠/前置关系，提示"你之前学过的 XX 是这个概念的基础"（场景 C 缺口）
- [x] **对话"/延伸"命令** — 用户输入 `/延伸` 或点击按钮，AI 解除"只基于字幕"约束，引入外部知识进行纵向深入（场景 C 缺口）

### 其他待实现
- [x] 复习设置（每日新卡片上限、复习上限）— `/reviews` 页面 SRS 设置面板
- [x] 批量操作（批量删除历史记录）— 主页批量管理模式 + 浮动操作栏
- [x] 数据清理工具 — 数据库维护模态框（VACUUM + 清理孤立概念）
- [x] 概念掌握度可视化 — `/api/mastery` + `ConceptMastery` 组件，展示整体分数、分级分布条形图、概念热力图

### P2 架构优化（2026-05-14）
- [x] **page.tsx 拆 hooks** — 主页面从 900+ 行拆分为 7 个独立 hook：`use-history.ts`、`use-batch-delete.ts`、`use-maintenance.ts`、`use-wizard.ts`、`use-manual-input.ts`、`use-backup-restore.ts`、`use-projects.ts`
- [x] **lib/db.ts 按领域拆分** — 单体 671 行拆分为 5 个领域文件 + 1 个 barrel：`db-video.ts`（视频 CRUD）、`db-chat.ts`（对话 + 章节）、`db-concept.ts`（概念节点与关系）、`db-srs.ts`（间隔重复）、`db-project.ts`（项目管理）。`lib/db.ts` 保留 `getDb` + `initDb` + 向后兼容 re-export，现有 API 路由零改动
- [x] **继续学习入口** — `ContinueLearning` 组件 + `/api/continue-learning`，主页显示最近未完成的对话视频，一键回到上次章节
- [x] **图谱脏检查** — `graph-view.tsx` 添加 `needsRenderRef`，d3-force tick + 拖拽/缩放时标记重绘，静止状态跳过 Canvas 全量绘制

## 推迟到未来版本

- 向量数据库 / RAG（笔记量 > 50 篇后再评估）
- 跨视频语义关联（当前用关键词/标签关联即可）
- Vercel 部署 / CI-CD 管道
- 多用户系统
- 坐标持久化（`localStorage` 保存节点位置）
- 概念同义词合并（embedding 语义匹配）
