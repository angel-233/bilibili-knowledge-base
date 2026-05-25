import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { config } from 'dotenv';
import { ANATOMY_PROMPT } from './prompt.js';

// Load .env
config();

const PROVIDER = process.env.LLM_PROVIDER || 'claude';
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-3-5-haiku-20241022';
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

function printUsage() {
  console.log('用法: node analyze.js <字幕文件路径>');
  console.log('');
  console.log('示例:');
  console.log('  node analyze.js samples/sample-1.txt');
  console.log('');
  console.log('环境变量:');
  console.log('  LLM_PROVIDER=claude|deepseek');
  console.log('  CLAUDE_API_KEY=sk-ant-xxx');
  console.log('  DEEPSEEK_API_KEY=sk-xxx');
  process.exit(1);
}

async function callClaude(prompt) {
  if (!CLAUDE_API_KEY) {
    throw new Error('缺少 CLAUDE_API_KEY，请检查 .env 文件');
  }

  const response = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: CLAUDE_MODEL,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      timeout: 120000,
    }
  );

  return response.data.content[0].text;
}

async function callDeepSeek(prompt) {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('缺少 DEEPSEEK_API_KEY，请检查 .env 文件');
  }

  const response = await axios.post(
    'https://api.deepseek.com/chat/completions',
    {
      model: DEEPSEEK_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4096,
      temperature: 0.1,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
      },
      timeout: 120000,
    }
  );

  return response.data.choices[0].message.content;
}

async function analyzeSubtitle(subtitlePath) {
  // Read subtitle file
  if (!fs.existsSync(subtitlePath)) {
    throw new Error(`字幕文件不存在: ${subtitlePath}`);
  }

  const subtitle = fs.readFileSync(subtitlePath, 'utf-8');
  const wordCount = subtitle.trim().split(/\s+/).length;
  const charCount = subtitle.length;

  console.log(`📄 字幕文件: ${path.basename(subtitlePath)}`);
  console.log(`   字符数: ${charCount} | 估算 token: ~${Math.ceil(charCount / 2)}`);
  console.log(`   提供商: ${PROVIDER}`);
  console.log(`   模型: ${PROVIDER === 'claude' ? CLAUDE_MODEL : DEEPSEEK_MODEL}`);
  console.log('');
  console.log('⏳ 正在分析...');

  // Build prompt
  const prompt = ANATOMY_PROMPT.replace('{{subtitle}}', subtitle);

  // Call API
  const startTime = Date.now();
  let rawOutput;

  try {
    if (PROVIDER === 'claude') {
      rawOutput = await callClaude(prompt);
    } else if (PROVIDER === 'deepseek') {
      rawOutput = await callDeepSeek(prompt);
    } else {
      throw new Error(`不支持的提供商: ${PROVIDER}。请使用 claude 或 deepseek`);
    }
  } catch (error) {
    if (error.response) {
      throw new Error(`API 错误: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    }
    throw error;
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`✅ 分析完成，耗时 ${duration} 秒`);
  console.log('');

  // Extract JSON
  let jsonStr = rawOutput;

  // Try to extract JSON from markdown code block
  const codeBlockMatch = rawOutput.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  // Try to extract JSON from curly braces
  const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonStr = jsonMatch[0];
  }

  // Parse JSON
  let result;
  try {
    result = JSON.parse(jsonStr);
  } catch (e) {
    console.error('❌ JSON 解析失败，原始输出:');
    console.error(rawOutput);
    throw new Error('LLM 返回的不是有效 JSON');
  }

  // Validate required fields
  const requiredFields = ['core_thesis', 'premises', 'logic_chain', 'key_evidence', 'author_bias'];
  const missingFields = requiredFields.filter(f => !(f in result));

  if (missingFields.length > 0) {
    console.warn(`⚠️  缺少字段: ${missingFields.join(', ')}`);
  }

  return result;
}

async function main() {
  const subtitlePath = process.argv[2];

  if (!subtitlePath) {
    printUsage();
  }

  try {
    const result = await analyzeSubtitle(subtitlePath);

    // Save output
    const baseName = path.basename(subtitlePath, path.extname(subtitlePath));
    const outputPath = `output-${baseName}.json`;

    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf-8');

    console.log('📊 分析结果:');
    console.log('═══════════════════════════════════════');
    console.log(`核心论点: ${result.core_thesis}`);
    console.log('');
    console.log(`前提假设 (${result.premises?.length || 0}):`);
    result.premises?.forEach((p, i) => console.log(`  ${i + 1}. ${p}`));
    console.log('');
    console.log(`逻辑链 (${result.logic_chain?.length || 0}):`);
    result.logic_chain?.forEach((l, i) => console.log(`  ${i + 1}. ${l}`));
    console.log('');
    console.log(`关键证据 (${result.key_evidence?.length || 0}):`);
    result.key_evidence?.forEach((e, i) => {
      const strengthEmoji = e.strength === 'strong' ? '🟢' : e.strength === 'moderate' ? '🟡' : e.strength === 'weak' ? '🔴' : '⚪';
      console.log(`  ${i + 1}. ${strengthEmoji} [${e.strength}] ${e.claim}`);
    });
    console.log('');
    console.log(`作者偏见: ${result.author_bias}`);
    console.log('═══════════════════════════════════════');
    console.log('');
    console.log(`💾 完整结果已保存到: ${outputPath}`);

  } catch (error) {
    console.error(`❌ 错误: ${error.message}`);
    process.exit(1);
  }
}

main();
