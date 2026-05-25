# Prompt 预验证脚本

验证解剖图 prompt 在真实字幕上的输出质量。

## 快速开始

### 1. 安装依赖

```bash
cd scripts/prompt-eval
npm install
```

### 2. 配置 API Key

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 API Key：

- **Claude**: 去 https://console.anthropic.com/ 注册，充值 $5 即可
- **DeepSeek**: 去 https://platform.deepseek.com/ 注册，充值 ¥10 即可

推荐先用 **DeepSeek**（更便宜，中文更好），验证 prompt 质量后再用 Claude 对比。

### 3. 准备字幕文件

把 B站知识视频的字幕保存为 `.txt` 文件，放到 `samples/` 目录下。

**获取字幕的方法：**

方法 A（推荐）: 用浏览器开发者工具
1. 打开 B站视频页面，按 F12 打开开发者工具
2. 切换到 Network（网络）标签，刷新页面
3. 搜索 "subtitle" 或 "json"，找到字幕文件 URL（通常是 `https://aisubtitle.hdslb.com/...`）
4. 右键 Open in new tab，复制内容保存为 `.txt`

方法 B: 用第三方工具
- 搜索 "B站字幕下载" 浏览器扩展
- 或搜索 "bilibili 字幕提取" 在线工具

方法 C: 手动复制
- 打开视频，复制字幕/评论区文字（较粗糙）

**选择什么样的视频测试？**

| 类型 | 目的 |
|------|------|
| 观点类（如 sample-1） | 测试逻辑链和偏见识别 |
| 数据/研究类 | 测试证据强度标注 |
| 教程/步骤类 | 测试逻辑链梳理 |
| 辩论/争议类 | 测试反例和前提假设 |

### 4. 运行分析

```bash
# 使用 DeepSeek（默认）
node analyze.js samples/sample-1.txt

# 使用 Claude
LLM_PROVIDER=claude node analyze.js samples/sample-1.txt
```

### 5. 评估输出质量

脚本会输出到 `output-xxx.json`，同时在终端打印摘要。

**评估标准（人工判断）：**

- [ ] **核心论点精准**：不是泛泛总结，能抓住作者真正想说什么
- [ ] **前提假设有洞察力**：找出了作者未明说但依赖的假设
- [ ] **逻辑链完整**：推理过程清晰，没有跳步
- [ ] **证据强度合理**：强的证据标注为 strong，轶事标注为 weak
- [ ] **偏见判断有据**：不是无中生有，能从字幕中找到依据
- [ ] **比看字幕理解更快**：读了解剖图后，比直接读字幕更能抓住重点

**通过标准：**
- 5 个视频中至少 4 个满足上述 6 项标准
- 核心论点和证据强度是最关键的两项，必须准确

### 6. 调整 Prompt

如果输出质量不达标：
1. 编辑 `prompt.js` 中的 `ANATOMY_PROMPT`
2. 重新运行脚本
3. 对比前后输出差异

**常见问题和修复方向：**

| 问题 | 修复方向 |
|------|----------|
| 核心论点太泛 | prompt 中加 "不能是泛泛的总结" |
| 前提假设找不出来 | 加 "找出作者未明说但依赖的假设" |
| 证据强度乱标 | 明确定义 strong/moderate/weak 的标准 |
| 输出不是 JSON | 加 "只返回 JSON，不要 markdown" |
| 字段缺失 | 加 "不要省略任何字段，缺失填'未能确定'" |

## 下一步

如果 prompt 验证通过：
1. 把 `prompt.js` 中的 prompt 复制到项目 `lib/prompts/anatomy.ts`
2. 开始搭建 Next.js 项目

如果验证不通过：
1. 继续调 prompt，直到质量达标
2. 不要开始编码——prompt 是核心价值，prompt 不行代码再好也没用
