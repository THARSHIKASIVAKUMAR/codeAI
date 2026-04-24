/**
 * CodeGenie AI — Client API Service
 *
 * In development: Vite proxies /api → http://localhost:3000, so we use '/api'.
 * In production build: falls back to window.location origin on port 3000.
 */

const getBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl !== '/api') return envUrl;           // explicit prod URL
  if (import.meta.env.DEV) return '/api';                  // Vite proxy in dev
  // Fallback for direct file-open (VS Code Webview or manual open)
  return `${window.location.protocol}//${window.location.hostname}:3000/api`;
};

const API_URL = getBaseUrl();

// ── Generic request helper ────────────────────────────────────────────────
async function request(method, endpoint, body = null, headers = {}) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API_URL}${endpoint}`, opts);

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      msg = err.error || err.message || msg;
    } catch {
      // Ignore JSON parsing failures and fall back to the HTTP status message.
    }
    throw new Error(msg);
  }
  return res.json();
}

// ── Code Generation ───────────────────────────────────────────────────────
export const generateCode = async (prompt, language, model, temperature, maxTokens, providerKeys = {}, onChunk = null) => {
  const headers = {};

  try {
    const isStream = !!onChunk;
    const body = { prompt, language, model, temperature, maxTokens, stream: isStream, providerKeys };

    if (!isStream) {
      return await request('POST', '/code/assist', body, headers);
    }

    // Streaming implementation
    const response = await fetch(`${API_URL}/code/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Generation failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        onChunk(event);
      }
    }
    return { success: true };
  } catch (error) {
    console.error('[API] generateCode error:', error.message);
    throw error;
  }
};

// ── Code Execution ────────────────────────────────────────────────────────
export const executeCode = async (code, language = 'javascript') => {
  try {
    return await request('POST', '/code/execute', { code, language });
  } catch (error) {
    console.error('[API] executeCode error:', error.message);
    throw error;
  }
};

// ── Terminal Command ──────────────────────────────────────────────────────
export const executeCommand = async (command) => {
  try {
    return await request('POST', '/code/terminal', { command });
  } catch (error) {
    console.error('[API] executeCommand error:', error.message);
    throw error;
  }
};

// ── Ollama Model Management ───────────────────────────────────────────────
export const listOllamaModels = async () => {
  try {
    return await request('GET', '/code/models');
  } catch {
    return { models: [] };
  }
};

export const pullOllamaModel = async (modelName, onProgress) => {
  try {
    const response = await fetch(`${API_URL}/code/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelName })
    });
    if (!response.ok) throw new Error(`Failed to start pull (HTTP ${response.status})`);

    // Stream the NDJSON progress updates
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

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
          if (onProgress) onProgress(data);
        } catch {
          // Ignore malformed progress chunks from the pull stream.
        }
      }
    }
    return { success: true };
  } catch (error) {
    console.error('[API] pullOllamaModel error:', error.message);
    throw error;
  }
};

// ── Auth ──────────────────────────────────────────────────────────────────
export const loginUser = async (email, password) => {
  return request('POST', '/auth/login', { email, password });
};

export const registerUser = async (username, email, password) => {
  return request('POST', '/auth/register', { username, email, password });
};

// ── Projects ──────────────────────────────────────────────────────────────
export const fetchProjects = async (token) => {
  return request('GET', '/projects', null, { Authorization: `Bearer ${token}` });
};

export const createProject = async (name, files, token) => {
  return request('POST', '/projects', { name, files }, { Authorization: `Bearer ${token}` });
};

// ── Health ────────────────────────────────────────────────────────────────
export const checkHealth = async () => {
  try {
    return await request('GET', '/health');
  } catch {
    return { status: 'offline' };
  }
};
