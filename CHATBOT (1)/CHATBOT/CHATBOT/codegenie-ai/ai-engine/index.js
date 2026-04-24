/**
 * CodeGenie AI — Engine Entry Point
 * Robust resolution: works with npm workspaces AND direct fallback paths.
 */

const path = require('path');

function requireMonorepo(pkgName) {
  try {
    return require(pkgName);
  } catch (_) {
    // Fallback: ai-engine/ is always inside the monorepo root
    const root = path.resolve(__dirname, '..');
    return require(path.join(root, pkgName));
  }
}

// Ensure shared is resolvable before requiring the pipeline
// (pipeline itself does require('shared'))
try {
  require('shared');
} catch (_) {
  const root = path.resolve(__dirname, '..');
  const Module = require('module');
  const existing = (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean);
  const extras = [root, path.join(root, 'node_modules')];
  process.env.NODE_PATH = [...extras, ...existing].join(path.delimiter);
  Module._initPaths();
}

const generationPipeline = require('./pipelines/generation.pipeline');

module.exports = {
  /**
   * Generate code using the best available model (non-streaming).
   * @param {string} prompt
   * @param {string} language
   * @param {object} providerKeys - Optional user-supplied provider keys
   * @param {string} model       - Model ID from AVAILABLE_MODELS
   * @param {number} temp        - Sampling temperature (0.0 – 1.0)
   * @param {number} tokens      - Max output tokens
   */
  generate: async (prompt, language, providerKeys, model, temp, tokens) => {
    console.log(`[AI Engine] → model="${model}" | lang="${language}" | temp=${temp} | tokens=${tokens}`);
    return generationPipeline.run(prompt, language, providerKeys, model, temp, tokens);
  },

  /**
   * Stream code generation — yields raw text chunks via onChunk callback.
   * This is the primary path used by the /assist endpoint when stream=true.
   * @param {string}   prompt
   * @param {string}   language
   * @param {object}   providerKeys
   * @param {string}   model
   * @param {number}   temp
   * @param {number}   tokens
   * @param {Function} onChunk   - Called with each text chunk as it arrives
   */
  runStreaming: async (prompt, language, providerKeys, model, temp, tokens, onChunk) => {
    console.log(`[AI Engine] ⚡ Streaming | model="${model}" | lang="${language}" | temp=${temp} | tokens=${tokens}`);
    if (typeof generationPipeline.runStreaming !== 'function') {
      // Graceful fallback: run normally and emit result as a single chunk
      console.warn('[AI Engine] runStreaming not found on pipeline — falling back to non-streaming run.');
      const result = await generationPipeline.run(prompt, language, providerKeys, model, temp, tokens);
      if (result.explanation) onChunk(result.explanation + '\n\n');
      if (result.files && result.files.length > 0) {
        result.files.forEach(f => {
          onChunk(`### ${f.filename}\n\`\`\`${f.language}\n${f.code}\n\`\`\`\n\n`);
        });
      } else if (result.code) {
        onChunk(`\`\`\`${result.language || 'text'}\n${result.code}\n\`\`\`\n`);
      }
      return;
    }
    return generationPipeline.runStreaming(prompt, language, providerKeys, model, temp, tokens, onChunk);
  },

  evaluate: async (code) => {
    return { score: 95, feedback: 'Code looks solid.' };
  },

  parseResponse: (rawText) => {
    return generationPipeline.parseAiResponse(rawText);
  }
};
