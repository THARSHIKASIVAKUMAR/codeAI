const test = require('node:test');
const assert = require('node:assert/strict');

const pipeline = require('../pipelines/generation.pipeline');
const { models } = require('shared');

test('shared model catalog exposes all provider families', () => {
  const providers = new Set(models.MODEL_CATALOG.map((model) => model.provider));

  assert.ok(providers.has('gemini'));
  assert.ok(providers.has('huggingface'));
  assert.ok(providers.has('openai'));
  assert.ok(providers.has('anthropic'));
  assert.ok(providers.has('deepseek'));
  assert.ok(providers.has('ollama'));
});

test('provider availability only marks configured providers as available', () => {
  const availability = pipeline.buildProviderAvailability(
    { gemini: 'g-key', huggingface: '', anthropic: '', openai: 'o-key', deepseek: '' },
    true,
    'qwen2.5-coder'
  );

  assert.equal(availability.gemini, true);
  assert.equal(availability.openai, true);
  assert.equal(availability.hf, false);
  assert.equal(availability.ollama, true);
});

test('auto routing prefers configured reasoning providers for coding tasks', () => {
  const selected = pipeline.pickAutoModel('auto', {
    gemini: true,
    hf: true,
    ollama: true,
    openai: false,
    anthropic: true,
    deepseek: false,
  }, {
    localPick: 'qwen2.5-coder',
    intent: 'generate',
  });

  assert.equal(selected, 'claude-3-5-sonnet-latest');
});

test('auto routing falls back to local model when cloud keys are absent', () => {
  const selected = pipeline.pickAutoModel('auto', {
    gemini: false,
    hf: false,
    ollama: true,
    openai: false,
    anthropic: false,
    deepseek: false,
  }, {
    localPick: 'qwen2.5-coder',
    intent: 'generate',
  });

  assert.equal(selected, 'qwen2.5-coder');
});

test('parser extracts thinking and file outputs from structured markdown', () => {
  const parsed = pipeline.parseAiResponse(`
<think>Inspect requirements first.</think>

### Planning
- Validate the route
- Generate the file

### app.js
\`\`\`javascript
export function sum(a, b) {
  return a + b;
}
\`\`\`
`);

  assert.deepEqual(parsed.thinking, ['Inspect requirements first.', '- Validate the route\n- Generate the file']);
  assert.equal(parsed.files.length, 1);
  assert.equal(parsed.files[0].filename, 'app.js');
  assert.match(parsed.explanation, /AI Thinking Process/);
});
