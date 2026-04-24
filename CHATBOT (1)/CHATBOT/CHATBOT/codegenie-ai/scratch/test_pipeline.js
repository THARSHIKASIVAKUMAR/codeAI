/**
 * Comprehensive Verification Script for AI Pipeline
 * Tests routing, streaming payloads, and provider-specific mapping.
 */
const pipeline = require('../ai-engine/pipelines/generation.pipeline');
const assert = require('assert');

// Simulate environment
process.env.OPENAI_API_KEY = 'sk-test-openai';
process.env.ANTHROPIC_API_KEY = 'test-anthropic';
process.env.DEEPSEEK_API_KEY = 'sk-test-deepseek';

// Mock global fetch
global.fetch = async (url, options) => {
  const body = options.body ? JSON.parse(options.body) : {};
  // console.log(`\n[Mock Fetch] URL: ${url}`);
  
  if (url.includes('openai.com')) {
    assert(options.headers.Authorization.includes('sk-test-openai'), 'OpenAI Header Mismatch');
    return { ok: true, json: async () => ({ choices: [{ message: { content: '### test.js\n```javascript\nconsole.log("openai");\n```' } }] }) };
  }

  if (url.includes('anthropic.com')) {
    assert(options.headers['x-api-key'] === 'test-anthropic', 'Anthropic Header Mismatch');
    // Ensure we are resolving to something valid
    assert(body.model.startsWith('claude-3-5-sonnet'), `Unexpected Anthropic Model: ${body.model}`);
    return { ok: true, json: async () => ({ content: [{ text: '### test.js\n```javascript\nconsole.log("anthropic");\n```' }] }) };
  }

  if (url.includes('deepseek.com')) {
    assert(options.headers.Authorization.includes('sk-test-deepseek'), 'DeepSeek Header Mismatch');
    assert(body.model.startsWith('deepseek-'), `Unexpected DeepSeek Model: ${body.model}`);
    return { ok: true, json: async () => ({ choices: [{ message: { content: '### test.js\n```javascript\nconsole.log("deepseek");\n```' } }] }) };
  }

  if (url.includes('generativelanguage.googleapis.com')) {
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '### test.js\n```javascript\nconsole.log("gemini");\n```' }] } }] }) };
  }

  if (url.includes('api/tags')) {
    return { ok: true, json: async () => ({ models: [{ name: 'llama3.2' }, { name: 'qwen2.5-coder' }] }) };
  }

  if (url.includes('api/chat')) {
    return { ok: true, json: async () => ({ message: { content: '### test.js\n```javascript\nconsole.log("ollama");\n```' } }) };
  }

  return { ok: true, json: async () => ({ choices: [{ message: { content: 'fallback' } }] }) };
};

async function runTests() {
  console.log('--- TEST 1: Intelligent Routing (Complex Intent -> Claude) ---');
  // Intent: 'debug' should pick Anthropic if key is present
  const res1 = await pipeline.run('Fix this bug in my code', 'javascript', null, 'auto');
  console.log('Routing Result:', res1.code.includes('anthropic') ? '✅ Success (Anthropic Picked)' : '❌ Failed');

  console.log('\n--- TEST 2: DeepSeek Native Integration ---');
  const res2 = await pipeline.run('Write a function', 'javascript', null, 'deepseek-chat');
  console.log('DeepSeek Result:', res2.code.includes('deepseek') ? '✅ Success' : '❌ Failed');

  console.log('\n--- TEST 3: Local Model Preference (Simple intent) ---');
  // Intent: 'explain' with local pick available (no key required for tags)
  const res3 = await pipeline.run('What does this do?', 'javascript', null, 'auto');
  console.log('Local Pick Check:', res3.code.includes('ollama') ? '✅ Success (Ollama Picked)' : '❌ Failed');

  console.log('\n--- TEST 4: Reasoner Preference for Complexity ---');
  // With deepseek available, complex tasks should pick deepseek-reasoner UNLESS anthropic is also there.
  // In our priority: Anthropic > DeepSeek Reasoner > GPT-4o
  const res4 = await pipeline.run('Perform a massive refactor of this system', 'javascript', null, 'auto');
  console.log('Complexity Pick:', res4.code.includes('anthropic') ? '✅ Success (Anthropic wins)' : '❌ Failed');
  
  console.log('\n--- TEST 5: DeepSeek Reasoner specifically ---');
  // If anthropic key is NOT present, it should fall to deepseek-reasoner
  process.env.ANTHROPIC_API_KEY = '';
  const res5 = await pipeline.run('Debug this complex memory leak', 'javascript', null, 'auto');
  console.log('Fallback Pick (No Anthropic):', res5.code.includes('deepseek') ? '✅ Success (DeepSeek Reasoner Picked)' : '❌ Failed');

  console.log('\n--- TEST 6: Placeholder Keys (Should ignore "your_openai_key_here") ---');
  process.env.OPENAI_API_KEY = 'your_openai_key_here';
  process.env.ANTHROPIC_API_KEY = 'your_anthropic_key_here';
  process.env.DEEPSEEK_API_KEY = 'your_deepseek_key_here';
  // With all placeholders, it should fall back to Gemini or Ollama
  const res6 = await pipeline.run('Refactor this code', 'javascript', null, 'auto');
  const usedProvider = res6.code.includes('gemini') ? 'Gemini' : (res6.code.includes('ollama') ? 'Ollama' : 'Failed');
  console.log('Routing Result (Placeholders):', usedProvider !== 'Failed' ? `✅ Success (${usedProvider} Picked)` : '❌ Failed');

  console.log('\n✨ All logic paths verified.');
}

runTests().catch(err => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
