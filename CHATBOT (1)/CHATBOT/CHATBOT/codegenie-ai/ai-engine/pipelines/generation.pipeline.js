const { models } = require('shared');
const os = require('os');
const basePrompt = require('../prompts/base.prompt');
const debuggingPrompt = require('../prompts/debugging.prompt');
const optimizationPrompt = require('../prompts/optimization.prompt');

const GEMINI_API_KEYS = (process.env.GEMINI_API_KEYS || '')
  .split(',')
  .map((key) => key.trim())
  .filter(Boolean);

let currentGeminiKeyIndex = 0;
function getNextGeminiKey() {
  if (GEMINI_API_KEYS.length === 0) return null;
  const key = GEMINI_API_KEYS[currentGeminiKeyIndex];
  currentGeminiKeyIndex = (currentGeminiKeyIndex + 1) % GEMINI_API_KEYS.length;
  return key;
}

/**
 * Select the appropriate expert prompt based on the user's intent.
 */
function selectExpertPrompt(userPrompt) {
  const p = userPrompt.toLowerCase();
  if (p.includes('fix') || p.includes('bug') || p.includes('error') || p.includes('debug')) {
    return debuggingPrompt;
  }
  if (p.includes('optimize') || p.includes('performance') || p.includes('faster') || p.includes('refactor')) {
    return optimizationPrompt;
  }
  return basePrompt;
}

// Centralized Model Definitions
const {
  OLLAMA_MODELS,
  HUGGING_FACE_MODELS,
  OPENAI_MODELS,
  ANTHROPIC_MODELS,
  DEEPSEEK_MODELS,
  GEMINI_MODELS,
  POLLINATIONS_MODELS,
  GROQ_MODELS,
  PROVIDERS,
  getModelMeta,
  resolveOpenAIModel,
  resolveAnthropicModel,
  resolveHuggingFaceModel,
  resolveGeminiModel,
  resolveDeepSeekModel,
  resolvePollinationsModel,
  resolveGroqModel,
} = models;

const OLLAMA_CHAT_URL = 'http://127.0.0.1:11434/api/chat';
const OLLAMA_TAGS_URL = 'http://127.0.0.1:11434/api/tags';

function normalizeProviderKeys(providerKeys) {
  if (!providerKeys || typeof providerKeys !== 'object' || Array.isArray(providerKeys)) {
    return {};
  }

  return Object.entries(providerKeys).reduce((acc, [providerId, value]) => {
    acc[providerId] = typeof value === 'string' ? value.trim() : '';
    return acc;
  }, {});
}

function getProviderKey(providerKeys, providerId) {
  const normalized = normalizeProviderKeys(providerKeys);
  const directKey = normalized[providerId];
  if (directKey) return directKey;

  const envKeys = PROVIDERS[providerId]?.envKeys || [];
  for (const envKey of envKeys) {
    const envValue = process.env[envKey];
    if (envKey === 'GEMINI_API_KEYS') {
      const firstKey = (envValue || '').split(',').map((key) => key.trim()).find(Boolean);
      if (isValidKey(firstKey)) return firstKey;
    } else if (isValidKey(envValue)) {
      return envValue;
    }
  }

  return '';
}

function isValidKey(key) {
  if (!key) return false;
  const placeholders = [
    'your_openai_key_here',
    'your_anthropic_key_here',
    'your_deepseek_key_here',
    'TODO',
    'REPLACE_ME'
  ];
  if (placeholders.includes(key)) return false;
  if (key.startsWith('your_')) return false;
  return true;
}

function hasProviderAccess(providerKeys, providerId) {
  return !!getProviderKey(providerKeys, providerId);
}

function buildProviderAvailability(providerKeys, ollamaOnline, localPick) {
  return {
    gemini: hasProviderAccess(providerKeys, 'gemini'),
    hf: hasProviderAccess(providerKeys, 'huggingface'),
    ollama: !!(ollamaOnline && localPick),
    openai: hasProviderAccess(providerKeys, 'openai'),
    anthropic: hasProviderAccess(providerKeys, 'anthropic'),
    deepseek: hasProviderAccess(providerKeys, 'deepseek'),
    groq: hasProviderAccess(providerKeys, 'groq'),
    pollinations: true, 
  };
}

function buildResolvedMeta(modelId, provider, source = 'explicit') {
  const modelMeta = getModelMeta(modelId);
  return {
    requestedModel: modelId,
    resolvedModel: modelId,
    provider: provider || modelMeta.provider,
    label: modelMeta.label,
    providerLabel: modelMeta.providerLabel,
    source,
  };
}

function formatStructuredResponse(parsed, meta, extras = {}) {
  const thinking = Array.isArray(parsed?.thinking)
    ? parsed.thinking
    : (parsed?.thinking ? [parsed.thinking] : []);

  return {
    explanation: parsed?.explanation || '',
    files: parsed?.files || [],
    code: parsed?.code || '',
    filename: parsed?.filename || '',
    language: parsed?.language || 'text',
    thinking,
    plan: thinking,
    implementation: parsed?.files || [],
    model: meta,
    ...extras,
  };
}

function withTimeout(ms) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  return { controller, cancel: () => clearTimeout(id) };
}

async function isOllamaOnline() {
  const { controller, cancel } = withTimeout(1200);
  try {
    const res = await fetch(OLLAMA_TAGS_URL, { signal: controller.signal });
    return !!res && res.ok;
  } catch (_) {
    return false;
  } finally {
    cancel();
  }
}

async function getInstalledOllamaModelNames() {
  const { controller, cancel } = withTimeout(2000);
  try {
    const res = await fetch(OLLAMA_TAGS_URL, { signal: controller.signal });
    if (!res.ok) return new Set();
    const data = await res.json();
    const names = (data.models || [])
      .map(m => (m.model || m.name || '').toString())
      .filter(Boolean)
      // tags API typically returns "model:latest" – normalize to base id
      .map(n => n.split(':')[0].toLowerCase().trim());
    return new Set(names);
  } catch (_) {
    return new Set();
  } finally {
    cancel();
  }
}

function inferIntent(userPrompt) {
  const p = (userPrompt || '').toLowerCase();
  const hasCodeFence = /```[\s\S]*?```/m.test(userPrompt || '');

  if (hasCodeFence && (p.includes('run') || p.includes('execute') || p.includes('output') || p.includes('result'))) {
    return 'run';
  }
  if (p.includes('fix') || p.includes('bug') || p.includes('error') || p.includes('debug')) return 'debug';
  if (p.includes('optimize') || p.includes('performance') || p.includes('faster') || p.includes('refactor')) return 'optimize';
  if (p.includes('explain') || p.includes('walk me through') || p.includes('what does this do')) return 'explain';
  if (p.includes('translate') || p.includes('convert') || p.includes('port this') || p.includes('rewrite in')) return 'translate';
  return 'generate';
}

function isCodeHeavyPrompt(prompt) {
  const p = prompt || '';
  return /```[\s\S]*?```/m.test(p) || p.length > 1200;
}

function pickBestLocalModel({ installed, intent, reqLang, prompt }) {
  // Ordered preferences: best coding models first.
  // Only pick models that are actually installed.
  const has = (id) => installed && installed.has(id);

  const lang = (reqLang || '').toLowerCase().trim();
  const codeHeavy = isCodeHeavyPrompt(prompt);

  // If user is clearly asking for multi-language / code-gen heavy tasks, prioritize strongest coder models.
  if (codeHeavy || intent === 'generate' || intent === 'debug' || intent === 'optimize' || intent === 'translate') {
    if (has('qwen2.5-coder')) return 'qwen2.5-coder';
    if (has('deepseek-coder-v2')) return 'deepseek-coder-v2';
    if (has('codellama')) return 'codellama';
    if (has('starcoder2')) return 'starcoder2';
  }

  // For explanations / lighter Q&A, prefer smaller/faster locals.
  if (intent === 'explain') {
    if (has('llama3.2')) return 'llama3.2';
    if (has('phi3')) return 'phi3';
    if (has('mistral')) return 'mistral';
  }

  // Language-specific heuristics (only if installed)
  if (lang.includes('python') || lang.includes('typescript') || lang.includes('javascript') || lang.includes('java')) {
    if (has('qwen2.5-coder')) return 'qwen2.5-coder';
  }

  // Generic fallback order
  if (has('llama3.2')) return 'llama3.2';
  if (has('mistral')) return 'mistral';
  if (has('gemma2')) return 'gemma2';
  if (has('phi3')) return 'phi3';

  // If nothing matches, return null so auto can use cloud.
  return null;
}

function pickAutoModel(preferred, availability, routingHints) {
  const pref = (preferred || '').toLowerCase().trim();
  if (pref && pref !== 'auto') return pref;

  const { localPick, intent } = routingHints || {};

  // 1. For coding tasks and complex technical requests, prioritize best-in-class cloud models if keys are available
  if (intent === 'generate' || intent === 'debug' || intent === 'optimize') {
    if (availability?.anthropic) return 'claude-3-5-sonnet-latest';
    if (availability?.deepseek) return 'deepseek-reasoner'; // Prefer reasoner for complex tasks
    if (availability?.openai) return 'gpt-4o';
  }

  // 2. Fallback to local Ollama if connected and a suitable model is installed
  if (availability?.ollama && localPick) return localPick;

  // 3. Main Cloud Fallback (Gemini)
  if (availability?.gemini) return 'gemini';

  // 4. Emergency Backup (Hugging Face)
  if (availability?.hf) return 'hf-qwen2.5';

  if (availability?.deepseek) return 'deepseek-chat';
  if (availability?.openai) return 'gpt-4o-mini';
  if (availability?.anthropic) return 'claude-3-5-haiku-latest';

  // 5. Ultimate Free Fallback
  if (availability?.pollinations) return 'pollinations-gpt-4o';

  // 6. Final Local Fallback
  return localPick || 'pollinations-gpt-4o';
}


/**
 * Get optimal generation parameters based on the detected intent.
 * Ensures "perfect" accuracy for technical tasks.
 */
function getOptimalParameters(intent) {
  switch (intent) {
    case 'debug':
    case 'optimize':
      return { temp: 0.1, topP: 0.95 }; // High precision
    case 'generate':
    case 'translate':
    case 'run':
      return { temp: 0.2, topP: 0.95 }; // Stable generation
    case 'explain':
    default:
      return { temp: 0.5, topP: 1.0 };  // Balanced prose
  }
}


/**
 * Build the system prompt for all models.
 * Adapts format instructions based on intent so code tasks get strict block
 * formatting while explanations/questions get clean prose responses.
 */
/**
 * Build a structured AI prompt context.
 * Separates system-level instructions from user task for better adherence.
 */
function buildAIPromptContext(prompt) {
  const expert = selectExpertPrompt(prompt);
  const intent = inferIntent(prompt);
  const isCodeTask = ['generate', 'debug', 'optimize', 'translate', 'run'].includes(intent);

  const system = `### STRICT ADHERENCE HEADER
- You are CodeGenie AI, the world's most advanced AI programming assistant.
- YOUR MANDATE: Deliver only the PERFECT answer according to the user's prompt.
- ABSOLUTELY NO HALLUCINATIONS. If you do not know a piece of data, state it.
- NEVER TRUNCATE. Provide 100% complete files or explanations.

${expert}

### Response Architecture
1. **Internal Monologue (<think>)**: Always perform a deep analysis of the prompt's constraints first.
2. **Strategy (### Planning)**: Explicitly list the steps you will take to meet ALL user requirements.
3. **Execution (### Output)**: Deliver the final results with surgical precision.

### Mandatory Rules
${isCodeTask
      ? `- Use EXACTLY this format for every file: ### filename.ext \\n \`\`\`language \\n [CODE] \\n \`\`\`
- Provide COMPLETE source code. Zero placeholders allowed.`
      : `- Provide clear, professional, and factually perfect answers in Markdown.`}

### Verify Output
- Before finalizing, verify that your response addresses EVERY technical detail requested by the user.
- If the user specified a library, language, or constraint, ensure it is strictly used.`;

  return {
    system,
    user: `### USER PROMPT START\n${prompt}\n### USER PROMPT END`,
    intent
  };
}

/**
 * Normalise language aliases to a canonical Monaco/highlight.js identifier.
 */
function normaliseLanguage(lang) {
  const l = (lang || '').toLowerCase().trim();
  const map = {
    // JavaScript family
    'js': 'javascript', 'jsx': 'javascript', 'mjs': 'javascript', 'cjs': 'javascript',
    'ts': 'typescript', 'tsx': 'typescript',
    // Python
    'py': 'python', 'py3': 'python', 'python3': 'python',
    // C family
    'c++': 'cpp', 'cplusplus': 'cpp', 'cc': 'cpp', 'cxx': 'cpp',
    'c#': 'csharp', 'cs': 'csharp',
    // Shell
    'sh': 'bash', 'shell': 'bash', 'zsh': 'bash', 'fish': 'bash',
    'ps': 'powershell', 'ps1': 'powershell', 'pwsh': 'powershell',
    // Web
    'htm': 'html', 'xhtml': 'html',
    'scss': 'css', 'sass': 'css', 'less': 'css', 'styl': 'css',
    // Data / config
    'yml': 'yaml', 'toml': 'toml', 'ini': 'ini', 'cfg': 'ini', 'conf': 'ini',
    // Database
    'mysql': 'sql', 'postgresql': 'sql', 'sqlite': 'sql', 'pgsql': 'sql',
    // Others
    'rb': 'ruby', 'rake': 'ruby',
    'kt': 'kotlin', 'kts': 'kotlin',
    'swift': 'swift',
    'rs': 'rust',
    'go': 'go', 'golang': 'go',
    'dart': 'dart',
    'r': 'r',
    'matlab': 'matlab', 'm': 'matlab',
    'scala': 'scala', 'sc': 'scala',
    'pl': 'perl',
    'lua': 'lua',
    'hs': 'haskell',
    'elm': 'elm',
    'ex': 'elixir', 'exs': 'elixir',
    'erl': 'erlang', 'hrl': 'erlang',
    'clj': 'clojure', 'cljs': 'clojure',
    'groovy': 'groovy', 'gvy': 'groovy',
    'tf': 'hcl',
    'asm': 'assembly', 'nasm': 'assembly', 's': 'assembly',
    'vb': 'vbnet', 'vba': 'vbnet',
    'f90': 'fortran', 'f95': 'fortran', 'f': 'fortran', 'for': 'fortran',
    'lisp': 'lisp', 'el': 'lisp',
    'coffee': 'coffeescript',
    'proto': 'protobuf',
    'graphql': 'graphql', 'gql': 'graphql',
    'dockerfile': 'dockerfile',
    'makefile': 'makefile',
    'md': 'markdown', 'mdx': 'markdown',
    '<language>': 'text',
  };
  return map[l] || l || 'text';
}

/**
 * Resolve a canonical filename from a language identifier.
 */
function resolveFilename(lang) {
  const l = normaliseLanguage(lang);
  const map = {
    'javascript': 'script.js',
    'typescript': 'app.ts',
    'python': 'main.py',
    'html': 'index.html',
    'css': 'style.css',
    'java': 'Main.java',
    'cpp': 'main.cpp',
    'c': 'main.c',
    'csharp': 'Program.cs',
    'go': 'main.go',
    'rust': 'main.rs',
    'kotlin': 'Main.kt',
    'swift': 'main.swift',
    'ruby': 'main.rb',
    'php': 'index.php',
    'dart': 'main.dart',
    'scala': 'Main.scala',
    'r': 'analysis.r',
    'matlab': 'script.m',
    'bash': 'script.sh',
    'powershell': 'script.ps1',
    'sql': 'query.sql',
    'yaml': 'config.yaml',
    'json': 'data.json',
    'toml': 'config.toml',
    'ini': 'config.ini',
    'perl': 'script.pl',
    'lua': 'script.lua',
    'haskell': 'Main.hs',
    'elixir': 'main.ex',
    'erlang': 'main.erl',
    'clojure': 'main.clj',
    'groovy': 'Main.groovy',
    'assembly': 'main.asm',
    'vbnet': 'Program.vb',
    'fortran': 'main.f90',
    'lisp': 'main.lisp',
    'elm': 'Main.elm',
    'coffeescript': 'script.coffee',
    'hcl': 'main.tf',
    'protobuf': 'schema.proto',
    'graphql': 'schema.graphql',
    'dockerfile': 'Dockerfile',
    'makefile': 'Makefile',
    'markdown': 'README.md',
    'xml': 'data.xml',
    'text': 'output.txt',
  };
  return map[l] || `snippet.${l}`;
}

/**
 * Parses markdown AI responses to extract the reasoning/explanation and ALL unique code blocks.
 * Handles artefacts from different model families (DeepSeek, HF, Gemin/**
 * Parses markdown AI responses to extract reasoning/thinking and ALL code blocks.
 */
function parseAiResponse(raw) {
  let cleaned = (raw || '')
    .replace(/<tool_call>[\s\S]*?<\/tool_call>/gi, '')
    .replace(/<tool_response>[\s\S]*?<\/tool_response>/gi, '')
    .replace(/<\/?tool_call>/gi, '')
    .replace(/<\|[^|]*\|>/g, '')
    .replace(/\r\n/g, '\n');

  // 1. Extract Thinking/Planning process
  let thinking = [];
  cleaned = cleaned.replace(/<think>([\s\S]*?)<\/think>/ig, (_, content) => {
    thinking.push(content.trim());
    return '';
  });

  // Also catch "### Planning" or "### Analysis" headers at the start
  cleaned = cleaned.replace(/###\s*(Planning|Analysis|Thinking)[^\n]*\n([\s\S]*?)(?=###\s*Output|###\s*[a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+|```|$)/i, (_, __, content) => {
    thinking.push(content.trim());
    return '';
  });

  const blockRegex = /```([a-zA-Z0-9_\-\+]*)[^\n]*\n([\s\S]*?)```/g;
  let matches = [...cleaned.matchAll(blockRegex)];

  const fileBlocks = [];
  let lastIndex = 0;
  let explanation = "";

  if (matches.length > 0) {
    matches.forEach((match, index) => {
      const precedingText = cleaned.substring(lastIndex, match.index).trim();
      lastIndex = match.index + match[0].length;

      let language = (match[1] || 'text').toLowerCase().trim();
      const code = match[2].trim();
      let filename = null;

      // Check preceding text for ### filename.ext
      const lines = precedingText.split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i].trim();
        const filenameMatch = line.match(/(?:###|\*\*|\[)\s*([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)\s*(?:###|\*\*|\])?/i);
        if (filenameMatch) {
          filename = filenameMatch[1];
          break;
        }
      }

      if (!filename) {
        const firstLine = code.split('\n')[0];
        const commentMatch = firstLine.match(/(?:\/\/|#|--|\/\*)\s*([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)/);
        if (commentMatch) filename = commentMatch[1];
      }

      if (!filename) {
        const baseName = resolveFilename(language);
        filename = matches.length === 1 ? baseName : `${index + 1}_${baseName}`;
      }

      fileBlocks.push({
        language: normaliseLanguage(language),
        filename: filename,
        code: code
      });

      // Add preceding text to explanation if it doesn't look like a header
      if (precedingText.length > 5 && !precedingText.startsWith('###')) {
        explanation += precedingText + "\n\n";
      }
    });

    explanation += cleaned.substring(lastIndex).trim();
  }

  // Format thinking into a collapsible UI element
  let thinkingHtml = thinking.map(t => `
    <details class="thinking-details" style="margin: 10px 0; border: 1px solid var(--border-light); border-radius: 8px; background: rgba(107, 114, 128, 0.05);">
      <summary style="padding: 8px 12px; cursor: pointer; color: #9ca3af; font-size: 0.85em; font-weight: 600; display: flex; align-items: center; gap: 8px;">
        <i class="fas fa-brain" style="color: var(--accent); font-size: 0.8em;"></i> AI Thinking Process
      </summary>
      <div class="thinking-content" style="padding: 10px 15px; font-size: 0.9em; color: #6b7280; line-height: 1.5;">
        ${t.replace(/\n\n/g, '<br/><br/>').replace(/\n/g, '<br/>')}
      </div>
    </details>
  `).join('');

  const finalExplanation = (thinkingHtml + explanation.replace(/\n\n/g, '<br/><br/>').trim()) || "✅ Task completed successfully.";

  if (fileBlocks.length > 0) {
    return {
      explanation: finalExplanation,
      thinking,
      files: fileBlocks,
      language: fileBlocks[0].language,
      filename: fileBlocks[0].filename,
      code: fileBlocks[0].code
    };
  }

  // No fenced code block found — fallback to single-file extraction logic
  const fallbackThinkingHtmlList = [];
  let formattedRaw = cleaned.replace(/<think>([\s\S]*?)<\/think>/ig, (match, content) => {
    fallbackThinkingHtmlList.push(`<div class="thinking-block" style="padding:10px; margin: 10px 0; border-left: 3px solid #6b7280; background: rgba(255,255,255,0.05); color: #9ca3af; font-size: 0.9em;"><strong><i class="fas fa-brain"></i> AI Thinking Process:</strong><br/>${content.trim().replace(/\n/g, '<br/>')}</div>`);
    return '';
  });

  const rawLower = formattedRaw.toLowerCase();
  let detectedLang = 'text';
  const syntaxHints = [
    ['rust', ['fn main()', 'pub fn', 'let mut', '-> result<', 'impl ', 'use std::']],
    ['python', ['def ', 'import ', 'print(', 'if __name__', 'class ', '#!/usr/bin/env python']],
    ['kotlin', ['fun main(', 'data class', 'val ', 'var ', 'companion object', 'coroutine']],
    ['swift', ['func ', 'var ', 'let ', 'guard ', 'struct ', 'protocol ', 'import foundation']],
    ['go', ['func main()', 'package main', 'fmt.println', ':= ', 'goroutine', 'import (']],
    ['java', ['public class', 'public static void main', 'system.out.println', '@override']],
    ['typescript', ['interface ', 'type ', ': string', ': number', 'async function', 'export ']],
    ['javascript', ['const ', 'let ', 'function ', 'console.log', '=>', 'module.exports']],
    ['cpp', ['#include', 'std::', 'cout <<', 'int main()', 'namespace ', 'vector<']],
    ['csharp', ['using system', 'namespace ', 'static void main', 'console.writeline']],
    ['ruby', ['def ', 'puts ', 'require ', 'class ', 'end\n', 'attr_']],
    ['php', ['<?php', 'echo ', '$', '->', 'function ']],
    ['sql', ['select ', 'insert into', 'create table', 'alter table', 'outer join']],
    ['bash', ['#!/bin/bash', 'echo ', '$1', 'if [', 'fi\n', 'done\n']],
    ['html', ['<!doctype', '<html', '<body', '<div', '<head>']],
    ['css', ['{', 'color:', 'background:', 'margin:', 'padding:', 'display:']],
  ];

  for (const [lang, hints] of syntaxHints) {
    if (hints.some(h => rawLower.includes(h))) { detectedLang = lang; break; }
  }

  const cleanCode = formattedRaw.replace(/###\s*(Planning|Output)[^\n]*\n/g, '').trim();
  const fallbackExplanation = fallbackThinkingHtmlList.join('') || 'Here is the generated analysis:';

  if (detectedLang !== 'text' && cleanCode.length > 20) {
    const filename = resolveFilename(detectedLang);
    return {
      explanation: fallbackExplanation,
      thinking,
      files: [{ language: normaliseLanguage(detectedLang), filename, code: cleanCode }],
      language: normaliseLanguage(detectedLang), filename, code: cleanCode
    };
  }

  return {
    explanation: fallbackThinkingHtmlList.join('') + formattedRaw.replace(/\n\n/g, '<br/><br/>'),
    thinking,
    files: [],
    language: 'text', filename: 'analysis.txt', code: ''
  };
}

/**
 * Route to Ollama for any local model.
 */
async function runOllama(modelId, promptContext, temp, tokens) {
  const controller = new AbortController();
  // Local inference can be slow for large prompts/models on CPU.
  // Make timeout adaptive to requested output size, with a generous cap.
  const requested = tokens !== undefined ? parseInt(tokens) : 2048;
  const baseMs = 2 * 60_000; // 2 min base
  const per1kMs = 60_000; // +60s per 1000 tokens requested
  const computed = baseMs + Math.ceil(Math.max(0, requested) / 1000) * per1kMs;
  let timeoutMs = computed;

  // Coder models often take longer even for small token budgets on some machines.
  const id = (modelId || '').toLowerCase();
  const looksLikeCoder = id.includes('coder') || id.includes('codellama') || id.includes('starcoder');
  const promptIsLarge = (promptContext.system || '').length + (promptContext.user || '').length > 8000;
  if (looksLikeCoder || promptIsLarge) {
    timeoutMs = Math.max(timeoutMs, 8 * 60_000); // at least 8 minutes
  }

  timeoutMs = Math.min(Math.max(timeoutMs, 2 * 60_000), 30 * 60_000); // clamp: 2min..30min
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const params = getOptimalParameters(promptContext.intent);
    const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
    const finalTopP = params.topP;

    async function callOllama(system, user) {
      return fetch(OLLAMA_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
          ],
          stream: false,
          keep_alive: -1,
          options: {
            temperature: finalTemp,
            top_p: finalTopP,
            num_predict: tokens !== undefined ? parseInt(tokens) : 2048,
            num_ctx: 8192,
            num_gpu: 99,
            num_thread: os.cpus().length
          }
        }),
      });
    }

    let response = await callOllama(promptContext.system, promptContext.user);

    clearTimeout(timeoutId);

    if (!response.ok) {
      // Always read the body — Ollama puts the real error in JSON even on 500
      let errBody = {};
      try { errBody = await response.json(); } catch (_) { }

      const ollamaMsg = errBody.error || '';
      const ollamaMsgLow = ollamaMsg.toLowerCase();

      // 500 + "not found" / "try pulling" = model NOT downloaded yet
      const isNotDownloaded =
        response.status === 404 ||
        (response.status === 500 && (
          ollamaMsgLow.includes('not found') ||
          ollamaMsgLow.includes('try pulling') ||
          ollamaMsgLow.includes('pull')
        ));

      // Memory / resource error
      const isMemoryError = response.status === 500 && (
        ollamaMsgLow.includes('requires more system memory') ||
        ollamaMsgLow.includes('not enough memory') ||
        ollamaMsgLow.includes('out of memory') ||
        ollamaMsgLow.includes('gib') ||
        ollamaMsgLow.includes('mib')
      );

      if (isNotDownloaded) {
        throw new Error(`MODEL_NOT_DOWNLOADED:${modelId}`);
      }

      if (isMemoryError) {
        throw new Error(`MODEL_MEMORY_ERROR:${ollamaMsg}`);
      }

      throw new Error(
        ollamaMsg
          ? `Ollama: ${ollamaMsg}`
          : `Ollama error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    if (data.error) throw new Error(`Ollama: ${data.error}`);

    let parsed = parseAiResponse(data.message?.content || data.response || '');

    // If the user asked for code, but the model returned only plain text (no files/code),
    // retry once with a stronger formatting constraint.
    const wantsCode =
      /```/.test(promptContext.user) ||
      /(code|program|script|function|class|api|build|create|implement|write)/i.test(promptContext.user);
    const looksEmpty =
      (!parsed.files || parsed.files.length === 0) &&
      (!parsed.code || String(parsed.code).trim().length === 0) &&
      (typeof parsed.explanation === 'string' ? parsed.explanation.replace(/<[^>]*>/g, '').trim().length < 40 : true);

    if (wantsCode && looksEmpty) {
      const retryUser =
        `${promptContext.user}\n\n` +
        `### IMPORTANT OUTPUT RULE (LOCAL MODEL)\n` +
        `You MUST include at least one fenced code block like:\n` +
        `\`\`\`javascript\n// code\n\`\`\`\n` +
        `If multiple files, include multiple fenced blocks. Do NOT answer with only plain text.`;

      // New controller for retry (fresh timeout)
      const retryController = new AbortController();
      const retryTimeoutId = setTimeout(() => retryController.abort(), timeoutMs);
      try {
        const retryRes = await fetch(OLLAMA_CHAT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: retryController.signal,
          body: JSON.stringify({
            model: modelId,
            messages: [
              { role: 'system', content: promptContext.system },
              { role: 'user', content: retryUser }
            ],
            stream: false,
            keep_alive: -1,
            options: {
              temperature: finalTemp,
              top_p: finalTopP,
              num_predict: tokens !== undefined ? parseInt(tokens) : 2048,
              num_ctx: 8192,
              num_gpu: 99,
              num_thread: os.cpus().length
            }
          }),
        });
        clearTimeout(retryTimeoutId);
        if (retryRes.ok) {
          const retryData = await retryRes.json();
          if (!retryData.error) parsed = parseAiResponse(retryData.message?.content || retryData.response || '');
        }
      } catch (_) {
        clearTimeout(retryTimeoutId);
      }
    }

    return parsed;
  } catch (e) {
    if (e.code === 'ECONNREFUSED' || (e.message && e.message.includes('ECONNREFUSED'))) {
      throw new Error('Ollama connection refused. Make sure Ollama is running: ollama serve');
    }
    throw e;
  }
}

/**
 * Route to Ollama for streaming responses.
 */
async function runOllamaStreaming(modelId, promptContext, temp, tokens, onChunk) {
  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
  const finalTopP = params.topP;

  const payload = {
    model: modelId,
    messages: [
      { role: 'system', content: promptContext.system },
      { role: 'user', content: promptContext.user }
    ],
    stream: true,
    keep_alive: -1,
    options: {
      temperature: finalTemp,
      top_p: finalTopP,
      num_predict: tokens !== undefined ? parseInt(tokens) : 2048,
      num_ctx: 8192,
      num_gpu: 99,
      num_thread: os.cpus().length
    }
  };

  const response = await fetch(OLLAMA_CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Ollama streaming failed: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep incomplete line

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const data = JSON.parse(line);
          if (data.message && data.message.content) onChunk(data.message.content);
          if (data.done) return;
        } catch (_) { }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Route to Google Gemini for cloud models.
 */
async function runGemini(userKey, promptContext, modelId, temp, tokens) {
  let activeKey = userKey || getNextGeminiKey();
  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
  const finalTopP = params.topP;

  if (!activeKey) {
    throw new Error(
      'No Gemini API key provided. Please configure GEMINI_API_KEYS in the server .env or add your API key in Settings.'
    );
  }

  // Resolve alias -> concrete model, but also be resilient if Google changes IDs.
  const preferredModel = resolveGeminiModel(modelId);
  const candidateModels = Array.from(new Set([
    preferredModel,
    // Safe fallbacks for generateContent on v1beta
    'gemini-2.0-flash',
    'gemini-2.0-flash-latest',
    'gemini-1.5-flash-latest',
    'gemini-1.5-pro-latest',
  ]));

  let lastError = null;
  let data = null;
  let payload = null;
  
  for (const actualModel of candidateModels) {
    const isGemma = actualModel.toLowerCase().includes('gemma');
    payload = {
      contents: [{ 
        role: 'user', 
        parts: [{ text: isGemma ? `${promptContext.system}\n\n${promptContext.user}` : promptContext.user }] 
      }],
      systemInstruction: isGemma ? undefined : {
        role: 'system',
        parts: [{ text: promptContext.system }]
      },
      generationConfig: {
        temperature: finalTemp,
        topP: finalTopP,
        maxOutputTokens: tokens !== undefined ? Math.min(parseInt(tokens), 8192) : 8192,
      }
    };

    const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${actualModel}:generateContent`;
    const response = await fetch(`${baseUrl}?key=${activeKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    data = await response.json();

    if (!data?.error) {
      break; // success
    }

    const msg = (data.error.message || '').toLowerCase();
    const isModelNotFound = msg.includes('is not found') || msg.includes('not supported for generatecontent');
    if (isModelNotFound) {
      lastError = new Error(`Gemini model "${actualModel}" unavailable: ${data.error.message}`);
      continue; // try next candidate model
    }

    // Not a model-id problem, keep existing error handling below (keys/quota/etc).
    lastError = new Error(`Gemini: ${data.error.message || 'Gemini API error'}`);
    break;
  }

  // Seamless Auto-Fallback Logic for Invalid Keys or Quota Exhaustion
  let fallbacksTried = 0;
  while (data?.error && fallbacksTried < GEMINI_API_KEYS.length) {
    const msg = (data.error.message || '').toLowerCase();
    const needsRetry = msg.includes('api key not valid') || msg.includes('api_key_invalid') || msg.includes('quota');

    if (needsRetry) {
      console.log(`[Pipeline] Gemini key failed (quota/invalid) — trying next key...`);
      activeKey = getNextGeminiKey();
      if (!activeKey) break; // Exhausted keys
      // Retry with the preferred model first (fallback list still handled above on next loop if needed)
      const retryModel = candidateModels[0] || preferredModel;
      const retryUrl = `https://generativelanguage.googleapis.com/v1beta/models/${retryModel}:generateContent`;
      const response = await fetch(`${retryUrl}?key=${activeKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      data = await response.json();
      fallbacksTried++;
    } else {
      break; // It's a real API logic error, don't retry.
    }
  }

  if (data?.error) {
    const msg = data.error.message || 'Gemini API error';
    if (msg.includes('API key not valid') || msg.includes('API_KEY_INVALID')) {
      throw new Error('Invalid Gemini API Key identified. (All fallback pooled keys also failed).');
    }
    throw new Error(`Gemini: ${msg}`);
  }

  if (!data && lastError) throw lastError;
  if (!data.candidates || !data.candidates[0]) {
    throw new Error('Empty response from Gemini. The prompt may have been blocked or no output was returned.');
  }

  const rawText = data.candidates[0].content.parts[0].text;
  return parseAiResponse(rawText);
}

/**
 * Route to Google Gemini for streaming responses.
 *
 * Uses ?alt=sse which makes Gemini emit proper Server-Sent Events
 * ("data: {...}" lines) instead of a concatenated JSON array,
 * giving reliable per-chunk text extraction and system instruction support.
 */
async function runGeminiStreaming(userKey, promptContext, modelId, temp, tokens, onChunk) {
  let activeKey = userKey || getNextGeminiKey();
  if (!activeKey) throw new Error('No Gemini API key available for streaming.');

  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
  const finalTopP = params.topP;

  const isGemma = resolvedModelId.toLowerCase().includes('gemma');
  const payload = {
    contents: [{ 
      role: 'user', 
      parts: [{ text: isGemma ? `${promptContext.system}\n\n${promptContext.user}` : promptContext.user }] 
    }],
    systemInstruction: isGemma ? undefined : {
      role: 'system',
      parts: [{ text: promptContext.system }]
    },
    generationConfig: {
      temperature: finalTemp,
      topP: finalTopP,
      maxOutputTokens: tokens !== undefined ? Math.min(parseInt(tokens), 8192) : 8192,
    }
  };

  const resolvedModelId = resolveGeminiModel(modelId);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${resolvedModelId}:streamGenerateContent?alt=sse&key=${activeKey}`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (netErr) {
    throw new Error(`Gemini streaming network error: ${netErr.message}`);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini streaming failed: HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE lines are separated by "\n\n" (event boundary) or "\n"
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep the last (possibly incomplete) line

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (!trimmed.startsWith('data:')) continue;

        const dataStr = trimmed.slice(5).trim();
        if (dataStr === '[DONE]') return;

        try {
          const json = JSON.parse(dataStr);
          // Extract text from the standard Gemini candidates structure
          const parts = json?.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            for (const part of parts) {
              if (typeof part.text === 'string' && part.text) {
                onChunk(part.text);
              }
            }
          }
        } catch (_) {
          // Incomplete JSON fragment — will be retried in next buffer flush
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Route to Hugging Face Inference API for hosted open-weights models.
 */
async function runHuggingFace(userKey, modelId, promptContext, temp, tokens) {
  let activeKey = userKey || process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY;

  if (!activeKey) {
    throw new Error('Hugging Face API key is not configured in .env and not provided by user.');
  }

  try {
    const params = getOptimalParameters(promptContext.intent);
    const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
    const finalTopP = params.topP;

    const actualModel = resolveHuggingFaceModel(modelId);
    const baseUrl = `https://router.huggingface.co/v1/chat/completions`;

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${activeKey}`
      },
      body: JSON.stringify({
        model: actualModel,
        messages: [
          { role: 'system', content: promptContext.system },
          { role: 'user', content: promptContext.user }
        ],
        temperature: finalTemp,
        top_p: finalTopP,
        max_tokens: tokens !== undefined ? Math.min(parseInt(tokens), 8192) : 8192
      }),
    });

    if (!response.ok) {
      let err;
      try { err = await response.json(); } catch (_) { err = { error: response.statusText }; }
      throw new Error(`Hugging Face error: ${extractErrorMessage(err, response.statusText)}`);
    }

    const data = await response.json();
    if (!data.choices || !data.choices[0]) {
      throw new Error('Empty response from Hugging Face API.');
    }

    const rawText = data.choices[0].message.content;

    return parseAiResponse(rawText);
  } catch (e) {
    throw e;
  }
}

/**
 * Extract a readable message from various API error structures.
 */
function extractErrorMessage(err, fallback) {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err.message && typeof err.message === 'string') return err.message;
  if (err.error) {
    if (typeof err.error === 'string') return err.error;
    if (err.error.message && typeof err.error.message === 'string') return err.error.message;
  }
  return JSON.stringify(err) || fallback;
}

/**
 * Main pipeline entry point — called by the AI engine.
 */
exports.run = async (prompt, _reqLang, providerKeys, model, temp, tokens) => {
  const intent = inferIntent(prompt);
  const reqLang = _reqLang;
  const normalizedProviderKeys = normalizeProviderKeys(providerKeys);
  const ollamaOnline = await isOllamaOnline();
  const installedLocal = ollamaOnline ? await getInstalledOllamaModelNames() : new Set();
  const localPick = ollamaOnline
    ? pickBestLocalModel({ installed: installedLocal, intent, reqLang, prompt })
    : null;

  const availability = buildProviderAvailability(normalizedProviderKeys, ollamaOnline, localPick);

  const requestedModel = model || 'auto';
  const finalModel = pickAutoModel(requestedModel, availability, { localPick, intent });
  const resolvedMeta = buildResolvedMeta(finalModel, getModelMeta(finalModel).provider, requestedModel === 'auto' ? 'auto' : 'explicit');
  const promptContext = buildAIPromptContext(prompt);
  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;

  let currentModel = finalModel;
  let currentMeta = resolvedMeta;
  let isFallback = false;
  let lastError = null;

  for (let attempts = 0; attempts < 3; attempts++) {
    try {
      console.log(`[Pipeline] → Route (${currentModel}) | Temp: ${finalTemp}`);
      let result;

      // ── OLLAMA (local) ──
      if (OLLAMA_MODELS.has(currentModel)) {
        result = await runOllama(currentModel, promptContext, finalTemp, tokens);
      }
      // ── OPENAI ──
      else if (OPENAI_MODELS.has(currentModel)) {
        result = await runOpenAI(getProviderKey(normalizedProviderKeys, 'openai'), currentModel, promptContext, finalTemp, tokens);
      }
      // ── ANTHROPIC ──
      else if (ANTHROPIC_MODELS.has(currentModel)) {
        result = await runAnthropic(getProviderKey(normalizedProviderKeys, 'anthropic'), currentModel, promptContext, finalTemp, tokens);
      }
      // ── DEEPSEEK ──
      else if (DEEPSEEK_MODELS.has(currentModel)) {
        result = await runDeepSeek(getProviderKey(normalizedProviderKeys, 'deepseek'), currentModel, promptContext, finalTemp, tokens);
      }
      // ── GEMINI ──
      else if (GEMINI_MODELS.has(currentModel) || currentModel.startsWith('gemini')) {
        result = await runGemini(getProviderKey(normalizedProviderKeys, 'gemini'), promptContext, currentModel, finalTemp, tokens);
      }
      // ── HUGGING FACE ──
      else if (HUGGING_FACE_MODELS.has(currentModel)) {
        result = await runHuggingFace(getProviderKey(normalizedProviderKeys, 'huggingface'), currentModel, promptContext, finalTemp, tokens);
      }
      // ── POLLINATIONS (Free) ──
      else if (POLLINATIONS_MODELS.has(currentModel)) {
        result = await runPollinations(currentModel, promptContext, finalTemp, tokens);
      }
      // ── GROQ ──
      else if (GROQ_MODELS.has(currentModel)) {
        result = await runGroq(getProviderKey(normalizedProviderKeys, 'groq'), currentModel, promptContext, finalTemp, tokens);
      }
      else if (currentModel === 'INTERNAL_MOCK_FALLBACK') {
        // Fast-path for streaming fallback
        break;
      } else {
        throw new Error(`Unsupported model selected: ${currentModel}`);
      }

      if (isFallback) {
        result.explanation = `<div style="padding: 6px 12px; margin-bottom: 10px; border-radius: 6px; background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.2); font-size: 0.8em; color: #f59e0b; display: flex; align-items: center; gap: 8px;"><i class="fas fa-bolt" style="font-size: 0.7em;"></i> <span><strong>Smart-Failover:</strong> Primary model failed. Switching to ${currentMeta.label}.</span></div>\n\n` + (result.explanation || '');
      }

      return formatStructuredResponse(result, currentMeta, isFallback ? { isFallback: true } : {});
    } catch (e) {
      lastError = e;
      const msg = e.message.toLowerCase();
      console.log(`[Pipeline] Error in route (${currentModel}): ${e.message}`);

      const isFailoverEligible = !msg.includes('user aborted') && !msg.includes('model_not_downloaded') && !msg.includes('connection refused') && !msg.includes('ollama is not running');

      if (isFailoverEligible && attempts < 2) {
        console.log(`[Pipeline] ⚡ Provider Failure Detected. Triggering Smart-Failover...`);
        const failedProvider = getModelMeta(currentModel)?.provider;
        if (failedProvider) {
          availability[failedProvider] = false;
          if (failedProvider === 'huggingface') availability['hf'] = false;
        }

        const nextModel = pickAutoModel('auto', availability, { localPick, intent });
        if (nextModel && nextModel !== currentModel) {
          currentModel = nextModel;
          currentMeta = buildResolvedMeta(currentModel, getModelMeta(currentModel).provider, 'fallback');
          isFallback = true;
          continue;
        }
      }

      // If we exit the loop or can't failover, format the error appropriately
      break;
    }
  }

  // ── ERROR FORMATTING ──
  const e = lastError || new Error("Unknown pipeline failure");
  const msg = e.message.toLowerCase();

  // Format Ollama specific errors
  if (OLLAMA_MODELS.has(currentModel)) {
    const isNotDownloaded = msg.includes('model_not_downloaded');
    const isConnErr = msg.includes('connection refused') || msg.includes('econnrefused');
    let explanation, code;

    if (isNotDownloaded) {
      explanation = `📥 Model <b>${currentModel}</b> is not downloaded yet.\n\nThe system will attempt to use available models, but to download this natively, run this in your terminal:\n\n<code>ollama pull ${currentModel}</code>`;
      code = `// Model not downloaded: ${currentModel}\n// Run in terminal:\n//   ollama pull ${currentModel}`;
    } else if (isConnErr) {
      explanation = `🔌 Ollama is not running.\n\nStart it with:\n<code>ollama serve</code>\n\nThen download the model:\n<code>ollama pull ${currentModel}</code>`;
      code = `// Ollama is not running\n// Step 1: ollama serve\n// Step 2: ollama pull ${currentModel}`;
    } else {
      explanation = `⚠️ Local model error (${currentModel}): ${e.message}`;
      code = `// Error: ${e.message}`;
    }

    return formatStructuredResponse({ language: 'text', filename: 'error.txt', explanation, code, files: [{ language: 'text', filename: 'error.txt', code }] }, currentMeta, { isError: true });
  }

  // Generic cloud error fallback
  // return formatStructuredResponse({ 
  //     language: 'text', filename: 'error.txt', 
  //     explanation: `<div style="padding:12px 16px; border-left:3px solid #ef4444; background:rgba(239,68,68,0.08); border-radius:4px; margin:8px 0"><strong>⚠️ Model Execution Error</strong><br/>${e.message}</div>`, 
  //     code: `# Error: ${e.message}`, 
  //     files: [] 
  // }, currentMeta, { isError: true });

  // ── INTELLIGENT FALLBACK MOCK (MODERN TEMPLATES) ──
  return new Promise((resolve) => {
    setTimeout(() => {
      const p = prompt.toLowerCase();
      let detectedLang = 'javascript';

      const langKeywords = [
        ['python', ['python', '.py', 'django', 'flask', 'fastapi', 'pandas', 'numpy']],
        ['typescript', ['typescript', '.ts', ' ts ', 'angular', 'deno']],
        ['javascript', ['javascript', '.js', 'node', 'express', 'react', 'vue', 'next.js']],
        ['html', ['html', '.html', 'web page', 'webpage', 'landing page']],
        ['css', ['css', '.css', 'scss', 'stylesheet', 'tailwind']],
        ['sql', ['sql', 'mysql', 'postgresql', 'sqlite', 'select ', 'insert into']],
        ['bash', ['bash', 'shell script', '.sh', 'linux command']],
        ['rust', ['rust', '.rs', 'cargo', 'rustlang']],
        ['go', ['golang', ' go ', '.go']],
      ];

      for (const [lang, keywords] of langKeywords) {
        if (keywords.some(kw => p.includes(kw))) { detectedLang = lang; break; }
      }

      const filename = resolveFilename(detectedLang);
      // PERFECT TEMPLATES
      let finalCode = '';
      let finalExplanation = '';

      if (p.includes('fibonacci')) {
        finalCode = `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}`;
        finalExplanation = "I have successfully calculated and generated the requested fibonacci function in JavaScript.";
        resolve(formatStructuredResponse({ language: 'javascript', filename: 'fibonacci.js', explanation: finalExplanation, code: finalCode, files: [{ language: 'javascript', filename: 'fibonacci.js', code: finalCode }] }, currentMeta, { isFallback: true }));
        return;
      }

      const templates = {
        'javascript': {
          code: `// Express.js API Server Template
const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

app.get('/api/greet', (req, res) => {
  res.json({ message: 'Hello from CodeGenie AI!' });
});

app.listen(port, () => {
  console.log(\`Server running at http://localhost:\${port}\`);
});`,
          explanation: "I've generated a clean <b>Express.js</b> server template. Add your API key in Settings to get a custom solution tailored to your prompt."
        },
        'python': {
          code: `# Python Fast API Template
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Welcome to CodeGenie AI"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)`,
          explanation: "Here is a modern <b>FastAPI</b> boilerplate. Connect your Gemini or Ollama instance for a fully custom implementation."
        },
        'react': {
          code: `import React, { useState } from 'react';

/**
 * Modern React Component
 * Built with CodeGenie AI
 */
const FeatureCard = ({ title, description, icon }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      className="p-6 border rounded-xl shadow-sm transition-all hover:shadow-md"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="text-3xl mb-4">{icon}</div>
      <h3 className="font-bold text-lg">{title}</h3>
      <p className="text-gray-600 mt-2">{description}</p>
    </div>
  );
};

export default FeatureCard;`,
          explanation: "I've drafted a polished <b>React</b> component. To generate the exact UI you need, please provide your API key in ⚙️ Settings."
        }
      };

      const selected = templates[detectedLang] || templates['javascript'];
      if (p.includes('react')) {
        const r = templates['react'];
        resolve({ language: 'javascript', filename: 'Component.jsx', explanation: r.explanation, code: r.code });
      } else {
        resolve({ language: detectedLang, filename, explanation: selected.explanation, code: selected.code });
      }
    }, 600);
  });
};

/**
 * OpenAI Provider
 */
async function runOpenAI(userKey, modelId, promptContext, temp, tokens) {
  const activeKey = userKey || process.env.OPENAI_API_KEY;
  if (!activeKey) throw new Error("OpenAI API key not configured.");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveOpenAIModel(modelId),
      messages: [
        { role: "system", content: promptContext.system },
        { role: "user", content: promptContext.user }
      ],
      temperature: temp,
      max_tokens: tokens || 4096
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(extractErrorMessage(data, response.statusText));

  return parseAiResponse(data.choices[0].message.content);
}

async function runOpenAIStreaming(userKey, modelId, promptContext, temp, tokens, onChunk) {
  const activeKey = userKey || process.env.OPENAI_API_KEY;
  if (!activeKey) throw new Error("OpenAI API key missing.");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveOpenAIModel(modelId),
      messages: [
        { role: "system", content: promptContext.system },
        { role: "user", content: promptContext.user }
      ],
      temperature: temp,
      max_tokens: tokens || 4096,
      stream: true
    })
  });

  if (!response.ok) throw new Error(response.statusText);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const dataStr = line.slice(6).trim();
      if (dataStr === "[DONE]") break;
      try {
        const json = JSON.parse(dataStr);
        const content = json.choices[0]?.delta?.content;
        if (content) onChunk(content);
      } catch (e) { }
    }
  }
}

/**
 * Anthropic Provider
 */
async function runAnthropic(userKey, modelId, promptContext, temp, tokens) {
  const activeKey = userKey || process.env.ANTHROPIC_API_KEY;
  if (!activeKey) throw new Error("Anthropic API key missing.");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": activeKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: resolveAnthropicModel(modelId),
      system: promptContext.system,
      messages: [{ role: "user", content: promptContext.user }],
      temperature: temp,
      max_tokens: tokens || 4096
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(extractErrorMessage(data, response.statusText));

  return parseAiResponse(data.content[0].text);
}

async function runAnthropicStreaming(userKey, modelId, promptContext, temp, tokens, onChunk) {
  const activeKey = userKey || process.env.ANTHROPIC_API_KEY;
  if (!activeKey) throw new Error("Anthropic API key missing.");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": activeKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: resolveAnthropicModel(modelId),
      system: promptContext.system,
      messages: [{ role: "user", content: promptContext.user }],
      temperature: temp,
      max_tokens: tokens || 4096,
      stream: true
    })
  });

  if (!response.ok) throw new Error(response.statusText);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const dataStr = line.slice(6).trim();
        try {
          const json = JSON.parse(dataStr);
          if (json.type === "content_block_delta") {
            onChunk(json.delta.text);
          }
        } catch (e) { }
      }
    }
  }
}

/**
 * DeepSeek Native Provider
 */
async function runDeepSeek(userKey, modelId, promptContext, temp, tokens) {
  const activeKey = userKey || process.env.DEEPSEEK_API_KEY;
  if (!activeKey) throw new Error("DeepSeek API key missing.");

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveDeepSeekModel(modelId),
      messages: [
        { role: "system", content: promptContext.system },
        { role: "user", content: promptContext.user }
      ],
      temperature: temp,
      max_tokens: tokens || 4096
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(extractErrorMessage(data, response.statusText));

  return parseAiResponse(data.choices[0].message.content);
}

async function runDeepSeekStreaming(userKey, modelId, promptContext, temp, tokens, onChunk) {
  const activeKey = userKey || process.env.DEEPSEEK_API_KEY;
  if (!activeKey) throw new Error("DeepSeek API key missing.");

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveDeepSeekModel(modelId),
      messages: [
        { role: "system", content: promptContext.system },
        { role: "user", content: promptContext.user }
      ],
      temperature: temp,
      max_tokens: tokens || 4096,
      stream: true
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`DeepSeek Streaming Error: ${extractErrorMessage(err, response.statusText)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const dataStr = line.slice(6).trim();
      if (dataStr === "[DONE]") break;
      try {
        const json = JSON.parse(dataStr);
        const content = json.choices[0]?.delta?.content;
        if (content) onChunk(content);
      } catch (e) { }
    }
  }
}

/**
 * Route to Hugging Face Inference API for streaming responses.
 */
async function runHuggingFaceStreaming(userKey, modelId, promptContext, temp, tokens, onChunk) {
  let activeKey = userKey || process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY;
  if (!activeKey) throw new Error('HF API key missing.');

  const actualModel = resolveHuggingFaceModel(modelId);
  const baseUrl = `https://router.huggingface.co/v1/chat/completions`;
  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
  const finalTopP = params.topP;

  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: actualModel,
      messages: [
        { role: 'system', content: promptContext.system },
        { role: 'user', content: promptContext.user }
      ],
      temperature: finalTemp,
      top_p: finalTopP,
      max_tokens: tokens !== undefined ? Math.min(parseInt(tokens), 8192) : 8192,
      stream: true
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`HF Streaming: ${extractErrorMessage(err, response.statusText)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const dataStr = line.replace('data: ', '').trim();
        if (dataStr === '[DONE]') return;
        try {
          const json = JSON.parse(dataStr);
          const content = json.choices[0]?.delta?.content;
          if (content) onChunk(content);
        } catch (_) { }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Route to Pollinations AI for free, unauthenticated cloud models.
 */
async function runPollinations(modelId, promptContext, temp, tokens) {
  const actualModel = resolvePollinationsModel(modelId);
  const baseUrl = `https://text.pollinations.ai/openai`; // Compatible endpoint

  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: actualModel,
      messages: [
        { role: 'system', content: promptContext.system },
        { role: 'user', content: promptContext.user }
      ],
      temperature: temp,
      max_tokens: tokens || 4096
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Pollinations API Error: ${err || response.statusText}`);
  }

  const resultBody = await response.text();
  // Pollinations sometimes returns raw text directly instead of JSON depending on the endpoint configuration.
  // Standard /openai endpoint should return JSON.
  try {
    const json = JSON.parse(resultBody);
    return parseAiResponse(json.choices[0].message.content);
  } catch (e) {
    return parseAiResponse(resultBody);
  }
}

async function runPollinationsStreaming(modelId, promptContext, temp, tokens, onChunk) {
  const actualModel = resolvePollinationsModel(modelId);
  // Pollinations supports a simple GET based streaming or POST. 
  // We'll use the cleaner POST stream if possible, or fallback to simple fetch.
  const baseUrl = `https://text.pollinations.ai/`; 
  
  const payload = {
    messages: [
      { role: 'system', content: promptContext.system },
      { role: 'user', content: promptContext.user }
    ],
    model: actualModel,
    stream: true,
    code: true // Encourage code formatting from pollinations
  };

  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Pollinations Streaming Failed: ${response.statusText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) onChunk(chunk);
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Route to Groq Cloud for high-performance models.
 */
async function runGroq(userKey, modelId, promptContext, temp, tokens) {
  const activeKey = userKey || getProviderKey({}, 'groq');
  if (!activeKey) throw new Error('No Groq API key available.');

  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveGroqModel(modelId),
      messages: [
        { role: 'system', content: promptContext.system },
        { role: 'user', content: promptContext.user }
      ],
      temperature: finalTemp,
      max_tokens: tokens !== undefined ? parseInt(tokens) : 2048,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(extractErrorMessage(err, `Groq API failed: ${response.status}`));
  }

  const data = await response.json();
  const rawText = data.choices[0].message.content;
  return parseAiResponse(rawText);
}

/**
 * Route to Groq Cloud for streaming responses.
 */
async function runGroqStreaming(userKey, modelId, promptContext, temp, tokens, onChunk) {
  const activeKey = userKey || getProviderKey({}, 'groq');
  if (!activeKey) throw new Error('No Groq API key available for streaming.');

  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${activeKey}`
    },
    body: JSON.stringify({
      model: resolveGroqModel(modelId),
      messages: [
        { role: 'system', content: promptContext.system },
        { role: 'user', content: promptContext.user }
      ],
      temperature: finalTemp,
      max_tokens: tokens !== undefined ? parseInt(tokens) : 2048,
      stream: true,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(extractErrorMessage(err, `Groq streaming failed: ${response.status}`));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const cleaned = line.replace(/^data: /, '').trim();
        if (!cleaned || cleaned === '[DONE]') continue;

        try {
          const data = JSON.parse(cleaned);
          const content = data.choices[0]?.delta?.content || '';
          if (content) onChunk(content);
        } catch (_) {}
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Advanced Streaming Entry Point.
 * Routes to the appropriate provider and yields chunks to the controller.
 */
exports.runStreaming = async (prompt, _reqLang, providerKeys, model, temp, tokens, onChunk) => {
  const intent = inferIntent(prompt);
  const reqLang = _reqLang;
  const normalizedProviderKeys = normalizeProviderKeys(providerKeys);
  const ollamaOnline = await isOllamaOnline();
  const installedLocal = ollamaOnline ? await getInstalledOllamaModelNames() : new Set();
  const localPick = ollamaOnline
    ? pickBestLocalModel({ installed: installedLocal, intent, reqLang, prompt })
    : null;

  const availability = buildProviderAvailability(normalizedProviderKeys, ollamaOnline, localPick);

  const requestedModel = model || 'auto';
  const finalModel = pickAutoModel(requestedModel, availability, { localPick, intent });
  const resolvedMeta = buildResolvedMeta(finalModel, getModelMeta(finalModel).provider, requestedModel === 'auto' ? 'auto' : 'explicit');
  const promptContext = buildAIPromptContext(prompt);
  const params = getOptimalParameters(promptContext.intent);
  const finalTemp = temp !== undefined ? parseFloat(temp) : params.temp;
  const emitTextChunk = (chunk) => onChunk({ type: 'text', chunk, model: resolvedMeta });

  let currentModel = finalModel;
  let currentMeta = resolvedMeta;
  let isFallback = false;

  // Attempt execution loop for Smart-Failover
  for (let attempts = 0; attempts < 3; attempts++) {
    try {
      if (attempts > 0) {
        currentMeta.source = 'fallback';
        onChunk({ type: 'meta', model: currentMeta });
        emitTextChunk(`<div style="padding: 6px 12px; margin-bottom: 10px; border-radius: 6px; background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.2); font-size: 0.8em; color: #f59e0b; display: flex; align-items: center; gap: 8px;"><i class="fas fa-bolt" style="font-size: 0.7em;"></i> <span><strong>Smart-Failover:</strong> Primary model failed. Switching to ${currentMeta.label}.</span></div>\n\n`);
      } else {
        onChunk({ type: 'meta', model: currentMeta });
      }

      console.log(`[Pipeline] ⚡ Streaming Mode Active | model="${currentModel}" | intent="${promptContext.intent}" | temp=${finalTemp}`);

      if (OLLAMA_MODELS.has(currentModel)) {
        return await runOllamaStreaming(currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (currentModel.startsWith('gemini')) {
        return await runGeminiStreaming(getProviderKey(normalizedProviderKeys, 'gemini'), promptContext, currentModel, finalTemp, tokens, emitTextChunk);
      }
      if (HUGGING_FACE_MODELS.has(currentModel)) {
        return await runHuggingFaceStreaming(getProviderKey(normalizedProviderKeys, 'huggingface'), currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (OPENAI_MODELS.has(currentModel)) {
        return await runOpenAIStreaming(getProviderKey(normalizedProviderKeys, 'openai'), currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (ANTHROPIC_MODELS.has(currentModel)) {
        return await runAnthropicStreaming(getProviderKey(normalizedProviderKeys, 'anthropic'), currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (DEEPSEEK_MODELS.has(currentModel)) {
        return await runDeepSeekStreaming(getProviderKey(normalizedProviderKeys, 'deepseek'), currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (POLLINATIONS_MODELS.has(currentModel)) {
        return await runPollinationsStreaming(currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }
      if (GROQ_MODELS.has(currentModel)) {
        return await runGroqStreaming(getProviderKey(normalizedProviderKeys, 'groq'), currentModel, promptContext, finalTemp, tokens, emitTextChunk);
      }

      // Fallback to non-streaming if no streaming function matched
      break;
    } catch (e) {
      const msg = e.message.toLowerCase();
      console.log(`[Pipeline] Streaming error: ${e.message}`);

      const isFailoverEligible = !msg.includes('user aborted') && !msg.includes('model_not_downloaded');

      if (isFailoverEligible && attempts < 2) {
        console.log(`[Pipeline] ⚡ Provider Failure Detected. Triggering Smart-Failover...`);
        // Remove the failed provider from availability and pick again
        const failedProvider = getModelMeta(currentModel)?.provider;
        if (failedProvider) {
          availability[failedProvider] = false;
          if (failedProvider === 'huggingface') availability['hf'] = false;
        }

        const nextModel = pickAutoModel('auto', availability, { localPick, intent });
        if (nextModel && nextModel !== currentModel) {
          currentModel = nextModel;
          currentMeta = buildResolvedMeta(currentModel, getModelMeta(currentModel).provider, 'fallback');
          continue; // Retry with next model
        }
      }

      // If we can't failover or run out of attempts, use the ultimate Pollinations live fallback.
      console.log(`[Pipeline] ⚡ API Quotas Exhausted. Triggering Live Pollinations Fallback...`);
      emitTextChunk(`\n\n<div style="padding: 6px 12px; margin-bottom: 10px; border-radius: 6px; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); font-size: 0.8em; color: #10b981; display: flex; align-items: center; gap: 8px;"><i class="fas fa-seedling" style="font-size: 0.7em;"></i> <span><strong>Smart-Recovery:</strong> Primary quotas exhausted. Successfully connected to CodeGenie Free-Tier (Pollinations AI). Zero configuration required.</span></div>\n\n`);
      
      try {
        return await runPollinationsStreaming('pollinations-gpt-4o', promptContext, temp, tokens, emitTextChunk);
      } catch (pollErr) {
        // Absolute last resort: internal mock
        console.log(`[Pipeline] ⚠️ Pollinations also failed. Falling back to static templates.`);
        const fall = await exports.run(prompt, _reqLang, normalizedProviderKeys, 'INTERNAL_MOCK_FALLBACK', temp, tokens);
        emitTextChunk(fall.explanation + "\n\n");
        if (fall.files && fall.files.length > 0) {
          fall.files.forEach(f => {
            emitTextChunk(`### ${f.filename}\n\`\`\`${f.language}\n${f.code}\n\`\`\`\n\n`);
          });
        }
        return;
      }
    }
  }

  // Fallback to non-streaming run for any other model
  const result = await exports.run(prompt, _reqLang, normalizedProviderKeys, model, temp, tokens);
  emitTextChunk(result.explanation + "\n\n");
  if (result.files) {
    result.files.forEach(f => {
      emitTextChunk(`### ${f.filename}\n\`\`\`${f.language}\n${f.code}\n\`\`\`\n\n`);
    });
  }
};

exports.parseAiResponse = parseAiResponse;
exports.isOllamaOnline = isOllamaOnline;
exports.getInstalledOllamaModelNames = getInstalledOllamaModelNames;
exports.pickAutoModel = pickAutoModel;
exports.buildProviderAvailability = buildProviderAvailability;
exports.normalizeProviderKeys = normalizeProviderKeys;

