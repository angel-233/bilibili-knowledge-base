# DESIGN.md — B站知识解剖室

> 版本：v1.0
> 日期：2026-05-13
> 适用范围：知识星空迭代（/graph 页面）及后续全局 UI 统一

---

## 1. 设计哲学： Scholar's Study（学者的书房）

你不是在使用一个工具，你是在和一位耐心的导师对话。

**核心感受**：温暖、克制、可信、专注。像一盏暖黄的台灯，一套用旧了但称手的文具，一位从不催促你、但总能在关键处点拨的老师。

**设计目标**：
- 降低认知负荷 —— 界面退后，内容前置
- 建立信任感 —— 不 flashy，不打扰，稳定可靠
- 激发探索欲 —— 渐进式展示，让发现成为乐趣
- 传递教学温度 —— 用色克制，间距呼吸感，排版清晰

---

## 2. 色彩系统

### 2.1 主色调（暖色中性基底）

| Token | Hex | 用途 |
|-------|-----|------|
| `background` | `#FAF8F5` | 页面主背景（暖白，减轻纯白刺眼感） |
| `surface` | `#FFFFFF` | 卡片、弹层、侧边栏底色 |
| `text-primary` | `#2D2926` | 主标题、正文（暖炭色，非纯黑） |
| `text-secondary` | `#6B6560` | 次要文字、时间戳、占位符 |
| `text-muted` | `#A8A29E` | 禁用态、最低层级信息 |
| `border` | `#E7E5E4` | 分割线、边框（stone-200） |

### 2.2 强调色（深琥珀 — 温暖而警醒）

| Token | Hex | 用途 |
|-------|-----|------|
| `accent` | `#B45309` | 主按钮、关键图标、当前态指示 |
| `accent-hover` | `#92400E` | 按钮 hover |
| `accent-light` | `#FEF3C7` | 徽章底色、轻量高亮背景 |

### 2.3 语义色（保持克制）

| Token | Hex | 用途 |
|-------|-----|------|
| `success` | `#15803D` | 成功提示（green-700，降低饱和度） |
| `warning` | `#B45309` | 警告提示（与 accent 统一，避免红黄刺眼） |
| `error` | `#DC2626` | 错误提示（red-600，保留辨识度） |
| `info` | `#57534E` | 信息提示（stone-600） |

### 2.4 图谱专用色（低饱和蓝 — 冷静、融入）

节点颜色使用低饱和蓝色系循环分配，与整体暖色基底形成「冷暖对比」，在保持克制的同时让节点从背景中浮现。

| Hex | 场景 |
|-----|------|
| `#1E3A5F` | 大节点（高频概念） |
| `#1E40AF` | 中高频节点 |
| `#2563EB` | 中频节点 |
| `#3B82F6` | 低频节点 |
| `#60A5FA` | 极小节点 |
| `#93C5FD` | 微节点 / 边缘点缀 |

**使用规则**：
- v1 按节点频率从高到低循环分配，无分类语义
- v2 引入视频分类后按类别着色（经济学 = 蓝色系，心理学 = 绿色系等）
- 所有蓝色在 `#FAF8F5` 背景上需满足 WCAG AA（4.5:1），实现后用浏览器 DevTools 验证

---

## 3. 字体系统

| 层级 | 尺寸 | 字重 | 行高 | 用途 |
|------|------|------|------|------|
| Hero | 40px | 700 | 1.2 | 页面主标题（仅知识星空大图） |
| H1 | 28px | 600 | 1.3 | 页面标题、空状态主文案 |
| H2 | 22px | 600 | 1.35 | 区块标题、侧边栏概念名 |
| H3 | 18px | 600 | 1.4 | 卡片标题、小标题 |
| Body | 16px | 400 | 1.7 | 正文、段落（1.7 行高保证中文阅读舒适度） |
| Caption | 14px | 400 | 1.5 | 标签、时间戳、辅助信息 |
| Mono | 14px | 400 | 1.5 | 代码块、数据标签 |

**字体栈**：
- 西文：`Geist, system-ui, -apple-system, sans-serif`
- 中文：`"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`
- 等宽：`Geist Mono, "SF Mono", Consolas, monospace`

---

## 4. 间距系统

基于 4px 的基数倍数，保持呼吸感：

| Token | 值 | 用途 |
|-------|-----|------|
| `space-1` | 4px | 图标内边距、紧凑间距 |
| `space-2` | 8px | 行内元素间距 |
| `space-3` | 12px | 按钮内边距、小卡片间距 |
| `space-4` | 16px | 标准卡片内边距 |
| `space-5` | 20px | 列表项间距 |
| `space-6` | 24px | 区块间距 |
| `space-8` | 32px | 大区块间距 |
| `space-10` | 40px | 页面级留白 |
| `space-16` | 64px | 最大留白 |

---

## 5. 组件规范

### 5.1 按钮

| 变体 | 背景 | 文字 | 边框 | Hover |
|------|------|------|------|-------|
| Primary | `accent` (#B45309) | 白色 | 无 | `accent-hover` (#92400E) |
| Secondary | `surface` | `text-primary` | `border` | `background` |
| Ghost | 透明 | `text-secondary` | 无 | `background` |

**尺寸**：
- sm：高 32px，内边距 8px 12px，文字 14px
- md：高 40px，内边距 12px 16px，文字 16px
- 圆角：8px（`rounded-lg`）

### 5.2 输入框

- 高度 40px，内边距 12px 16px
- 边框：`border` 色，1px solid
- Focus：`ring-2 ring-accent/30`，边框变为 `accent`
- 背景：`surface`
- 占位符颜色：`text-muted`
- 圆角：8px

### 5.3 卡片

- 背景：`surface`
- 边框：`border`，1px solid
- 圆角：12px（`rounded-xl`）
- 阴影：`shadow-sm`（极轻微，几乎不可见，靠边框区分层级）
- 内边距：24px（`p-6`）

### 5.4 徽章（Badge）

| 变体 | 背景 | 文字 | 用途 |
|------|------|------|------|
| default | `accent-light` | `accent` | 主标签、关键状态 |
| secondary | `background` | `text-secondary` | 普通标签 |
| outline | 透明 | `text-secondary` | 可点击标签 |

尺寸：高 24px，内边距 4px 10px，文字 12px，圆角 full。

### 5.5 侧边栏（知识星空右侧面板）

- **布局**：Flat section 设计，无 card 嵌套。使用 `border-t` 分隔区块。
- **层级**：
  1. 概念名称（H2，大号加粗，无 card 包裹）
  2. 来源视频列表（flat row：`hover:bg-muted` + `cursor-pointer`）
  3. 关联概念标签（水平排列 Badge）
  4. 类比说明（`bg-muted/50` 引用块，`border-l-2 border-primary/30`）
- **宽度**：最小 280px，最大 400px，默认展开，可关闭收缩为图标栏
- **动画**：滑入 300ms ease-out，内容 stagger 50ms 渐显

---

## 6. 知识星空页面规范

### 6.1 页面布局

```
+------------------------------------------+
| Header (56px)                             |
|  [← 回到解剖室]  知识星空        [设置]    |
+------------------------------------------+
|                                          |
|  图画布 (70%)    |     侧边栏 (30%)       |
|                  |     min 280px          |
|                  |     max 400px          |
|                  |                        |
|  [d3-force 渲染]  |  [概念详情]            |
|                  |  [来源视频列表]         |
|                  |  [关联概念标签]         |
|                  |  [类比说明]            |
|                  |                        |
+------------------------------------------+
```

- 主区域高度：`calc(100vh - 56px)`
- 画布与侧边栏分界线：1px `border`
- 画布背景：与页面背景一致（`bg-background`），不另设 canvas 背景色

### 6.2 节点设计

| 属性 | 规则 |
|------|------|
| 大小 | 按 `videoIds.length` 加权，最小 6px，最大 20px |
| 颜色 | 低饱和蓝色系循环分配（见 2.4） |
| 标签 | 半径 ≥ 8px 时显示；中文 > 6 字截断加省略号；缩放 < 0.5 时隐藏所有标签 |
| Hover | 放大 1.2 倍，显示完整标签 tooltip（无边框白色背景 + shadow-md，padding 8px 12px，圆角 6px） |
| 命中区 | 可见半径最小 6px，invisible hit area 扩展至 44px |

### 6.3 边设计

- 默认：1px stroke，`#CBD5E1`
- 关联高亮：2px stroke，`#94A3B8`
- 非关联边（选中节点时）：opacity 0.05

### 6.4 高亮规则

选中节点时：
- 关联节点：opacity 1.0（正常）
- 非关联节点：opacity 0.15，过渡 200ms
- 关联边：stroke-width 增至 2px
- 非关联边：opacity 0.05

### 6.5 画布控制（右下角悬浮）

```
[+]
[−]
[⟲]
```

- 垂直排列，默认 opacity 60%，hover 变 100%
- 按钮尺寸 28px，圆角 full
- 背景：`bg-background/80 backdrop-blur`，border shadow-sm
- 功能：放大（×1.3）、缩小（÷1.3）、重置视角（fit 所有节点入屏，留 40px padding）

### 6.6 冷启动提示

当数据库中存在旧视频（无动态概念节点，即未通过对话式萃取生成 `concept_nodes`）时：
- Header 下方显示 dismissible banner
- 样式：`variant="warning"`
- 文案：「部分旧视频尚未生成概念地图，重新进行对话式萃取即可解锁更完整的知识网络」
- 操作：「知道了」按钮，点击后写入 `localStorage`，不再显示

---

## 7. 交互规范

### 7.1 节点交互

| 操作 | 反馈 |
|------|------|
| Hover | 节点放大 1.2x，cursor 变为 pointer，显示完整标签 tooltip |
| 单击 | 高亮关联节点/边；侧边栏滑入/更新，展示概念详情 |
| 双击 | 跳转回主页（`/`）并自动加载该概念最早来源视频的对话界面 |

### 7.2 键盘导航

| 按键 | 行为 |
|------|------|
| Tab / Shift+Tab | 在节点间循环（按节点大小降序，大的先 focus） |
| Enter | 选中当前 focus 节点（等同单击） |
| Esc | 关闭侧边栏 |
| R | 重置视角 |

### 7.3 首次访问引导

- 检测 `localStorage.getItem('kg_tour_seen')`
- 未设置时显示中央浮层：
  - 标题：「你的知识星空」
  - 说明：「点击任意节点查看它来自哪些视频、与哪些概念相关」「双击节点可跳回该视频的解剖图」
  - 按钮：「开始探索」
- 点击后写入 `localStorage`，永不再显示

### 7.4 常驻图例

- 位置：画布右下角（控制按钮上方或旁边）
- 内容：🔵 概念节点 — 大小 = 出现频率，灰线 = 关联
- 样式：mini 尺寸，文字 12px，半透明背景，hover 时完全不透明

### 7.5 空状态

- 0 个视频：引导文案「解剖你的第一个视频，知识星空将在这里生长」+ 返回主页按钮
- 1-2 个视频：正常渲染，节点少但能用
- 3+ 个视频：开始出现跨视频连接，体验渐入佳境

---

## 8. 响应式设计

### 8.1 断点规则

| 断点 | 行为 |
|------|------|
| ≥1024px | 正常 70/30 分栏 |
| ＜1024px | 侧边栏变为 shadcn Sheet 抽屉，从右侧滑出（占 viewport 80%，max-w-md），点击遮罩或按 Esc 关闭 |

### 8.2 移动端适配

- v1 以桌面端为主
- d3-force + Canvas 2D 渲染，支持触摸事件（捏合缩放、单指拖拽）
- 若涉及平板使用，v1 完成后再评估 touch 交互优化

---

## 9. 可访问性

### 9.1 屏幕阅读器

- Canvas 下方提供视觉隐藏的语义化列表 `<ul>`
- 每项包含：概念名、来源视频数、关联概念数
- 画布 `aria-label`：「知识网络图，共 N 个概念节点，M 条关联」

### 9.2 减少动效

- 尊重 `prefers-reduced-motion`
- 力导向模拟时间步长设为 0（静态布局）
- 侧边栏动画禁用

### 9.3 色彩对比

- 所有文字/背景组合需满足 WCAG AA（4.5:1）
- 实现后使用浏览器 DevTools 验证
- 若蓝色系节点不满足，加深颜色直至通过

---

## 10. 文件引用

| 文件 | 用途 |
|------|------|
| `app/graph/page.tsx` | 知识星空主页面 |
| `components/graph-view.tsx` | 图渲染组件（d3-force + Canvas 2D） |
| `components/graph-sidebar.tsx` | 侧边栏组件（概念详情 + 来源视频 + 延伸阅读） |
| `components/graph-tour.tsx` | 首次访问引导浮层 |
| `components/concept-mastery.tsx` | 概念掌握度可视化面板 |
| `components/continue-learning.tsx` | 主页继续学习入口卡片 |
| `components/error-boundary.tsx` | 通用错误边界 |
| `lib/graph-data-v2.ts` | 新版图数据构建逻辑（从 `concept_nodes` 动态构建） |
| `app/api/graph-data-v2/route.ts` | 新版图数据 API |
| `~/.gstack/projects/bilibili-knowledge-base/designs/design-system-20260513/preview.html` | 设计系统视觉预览 |

---

## 11. 变更记录

| 日期 | 变更 | 作者 |
|------|------|------|
| 2026-05-14 | v1.1 — 更新文件引用（graph-data-v2、db 拆分、新组件）、修正过时描述（concept_map→concept_nodes、解剖图→对话界面） | Claude Code |
| 2026-05-13 | v1.0 初稿 — 知识星空设计系统确立 | Claude Code + 果粒橙 |
