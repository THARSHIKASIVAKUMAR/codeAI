const path = require('path');

// ─── Robust monorepo resolution ───────────────────────────────────────────
// Support both: npm-workspace symlink  AND  direct relative path (fallback)
function requireMonorepo(pkgName) {
  try {
    return require(pkgName);
  } catch (_) {
    const root = path.resolve(__dirname, '..', '..', '..'); // server/src/controllers → root
    return require(path.join(root, pkgName));
  }
}

const aiEngine       = requireMonorepo('ai-engine');
const sandboxExecutor = requireMonorepo('sandbox');

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';

function extractFirstFencedCode(prompt) {
  const m = (prompt || '').match(/```([a-zA-Z0-9_\-\+]*)[^\n]*\n([\s\S]*?)```/m);
  if (!m) return null;
  return { langHint: (m[1] || '').trim().toLowerCase(), code: (m[2] || '').trim() };
}

function inferIntent(prompt) {
  const p = (prompt || '').toLowerCase();
  const hasCodeFence = /```[\s\S]*?```/m.test(prompt || '');

  if (hasCodeFence && (p.includes('run') || p.includes('execute') || p.includes('output') || p.includes('result'))) return 'run';
  if (p.includes('fix') || p.includes('bug') || p.includes('error') || p.includes('debug')) return 'debug';
  if (p.includes('optimize') || p.includes('performance') || p.includes('faster') || p.includes('refactor')) return 'optimize';
  if (p.includes('explain') || p.includes('walk me through') || p.includes('what does this do')) return 'explain';
  if (p.includes('translate') || p.includes('convert') || p.includes('port this') || p.includes('rewrite in')) return 'translate';
  return 'generate';
}

async function safeSandboxRun(code, language) {
  // sandbox package is intended to be the safe executor. Keep a hard timeout in sandbox itself.
  return sandboxExecutor.run(code, language);
}

// ── Code Generation ──────────────────────────────────────────────────────
exports.generateCode = async (req, res) => {
  try {
    const { prompt, language, model, temperature, maxTokens, providerKeys = {} } = req.body;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    console.log(`[Controller] generateCode | model=${model} | lang=${language}`);
    const codeResponse = await aiEngine.generate(prompt, language, providerKeys, model, temperature, maxTokens);
    return res.json({ code: codeResponse });
  } catch (error) {
    console.error('[Controller] generateCode error:', error.message);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Assist endpoint: analyze prompt and execute accordingly.
 * - If prompt requests "run/execute" and includes fenced code, execute in sandbox first.
 * - Then ask the AI to answer with the execution result as context (or to debug if it failed).
 */
exports.assist = async (req, res) => {
  try {
    const { prompt, language, model, temperature, maxTokens, stream, providerKeys = {} } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const intent = inferIntent(prompt);
    const fenced = extractFirstFencedCode(prompt);

    let execContext = '';
    if (intent === 'run' && fenced?.code) {
      const execLang = (language || fenced.langHint || 'javascript').toLowerCase().trim() || 'javascript';
      try {
        const result = await safeSandboxRun(fenced.code, execLang);
        execContext =
          `\n\n### Execution Result (sandbox)\n` +
          `Language: ${execLang}\n` +
          `Result:\n\`\`\`\n${typeof result === 'string' ? result : JSON.stringify(result, null, 2)}\n\`\`\`\n`;
      } catch (e) {
        execContext =
          `\n\n### Execution Result (sandbox)\n` +
          `Language: ${(language || fenced.langHint || 'javascript')}\n` +
          `Status: FAILED\n` +
          `Error:\n\`\`\`\n${e.message}\n\`\`\`\n`;
      }
    }

    const routedPrompt = execContext
      ? `${prompt}\n\nUse the sandbox execution result above to answer the user perfectly. If there is an error, debug and propose a fix.`
      : prompt;

    console.log(`[Controller] assist | intent=${intent} | model=${model || 'auto'} | stream=${!!stream}`);

    // ── STREAMING PATH ──
    if (stream) {
      res.setHeader('Content-Type', 'application/x-ndjson');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      try {
        let rawText = '';
        await aiEngine.runStreaming(routedPrompt, language, providerKeys, model || 'auto', temperature, maxTokens, (event) => {
          if (event?.type === 'meta') {
            res.write(`${JSON.stringify(event)}\n`);
            return;
          }

          rawText += event?.chunk || '';
          const parsed = aiEngine.parseResponse(rawText);
          res.write(`${JSON.stringify({
            type: 'snapshot',
            rawText,
            parsed,
            model: event?.model || null
          })}\n`);
        });
        const finalParsed = aiEngine.parseResponse(rawText);
        res.write(`${JSON.stringify({ type: 'done', rawText, parsed: finalParsed })}\n`);
        return res.end();
      } catch (streamErr) {
        console.error('[Controller] Streaming error:', streamErr.message);
        res.write(`${JSON.stringify({ type: 'error', error: streamErr.message })}\n`);
        return res.end();
      }
    }

    // ── NORMAL PATH (Fallback) ──
    const codeResponse = await aiEngine.generate(routedPrompt, language, providerKeys, model || 'auto', temperature, maxTokens);
    return res.json({ code: codeResponse, intent, executed: !!execContext });
  } catch (error) {
    console.error('[Controller] assist error:', error.message);
    return res.status(500).json({ error: error.message });
  }
};

// ── Code Execution (JS Sandbox) ──────────────────────────────────────────
exports.executeCode = async (req, res) => {
  try {
    const { code, language } = req.body;
    if (!code) return res.status(400).json({ error: 'Code is required' });

    const executionResult = await sandboxExecutor.run(code, language);
    return res.json({ success: true, result: executionResult });
  } catch (error) {
    console.error('[Controller] executeCode error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
};

// ── Code Comparison ──────────────────────────────────────────────────────
exports.compareCode = async (req, res) => {
  return res.json({ message: 'Comparison logic active.' });
};

// ── Terminal Execution ───────────────────────────────────────────────────
exports.executeTerminal = async (req, res) => {
  try {
    const { command } = req.body;
    if (!command) return res.status(400).json({ error: 'Command is required' });

    const { exec } = require('child_process');
    exec(command, { cwd: process.cwd(), timeout: 15000 }, (error, stdout, stderr) => {
      if (error) {
        return res.json({ success: false, output: stderr || error.message });
      }
      res.json({ success: true, output: stdout || 'Command executed successfully.' });
    });
  } catch (error) {
    console.error('[Controller] terminal error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
};

// ── Ollama: List installed models ────────────────────────────────────────
exports.listOllamaModels = async (req, res) => {
  try {
    const response = await fetch(`${OLLAMA_BASE}/api/tags`);
    if (!response.ok) return res.json({ models: [] });
    const data = await response.json();
    return res.json({ models: data.models || [] });
  } catch (_) {
    // Ollama not running — return empty gracefully
    return res.json({ models: [] });
  }
};

// ── Ollama: Pull / download a model with streaming progress ─────────────
exports.pullOllamaModel = async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'Model name required' });

  try {
    const ollamaRes = await fetch(`${OLLAMA_BASE}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model, stream: true })
    });

    if (!ollamaRes.ok) {
      return res.status(502).json({ error: `Ollama pull failed with status ${ollamaRes.status}` });
    }

    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-cache');

    // Node 18+ native fetch — pipe manually
    const reader = ollamaRes.body.getReader();
    const pump = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) { res.end(); break; }
          res.write(value);
        }
      } catch (_) {
        res.end();
      }
    };
    pump();
  } catch (e) {
    if (e.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'Ollama is not running. Start with: ollama serve' });
    }
    return res.status(500).json({ error: e.message });
  }
};
