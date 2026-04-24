/**
 * Diagnostic Script for CodeGenie AI
 * This script tests connectivity to Ollama, Gemini, and Hugging Face.
 */

const pipeline = require('../ai-engine/pipelines/generation.pipeline');
require('dotenv').config();

async function diagnose() {
  console.log('=== STARTING DIAGNOSTIC ===');

  // 1. Check Ollama
  console.log('\n[1/3] Checking Ollama...');
  const online = await pipeline.isOllamaOnline();
  console.log(`- Online: ${online}`);
  if (online) {
    const installed = await pipeline.getInstalledOllamaModelNames();
    console.log(`- Installed Models: ${Array.from(installed).join(', ')}`);
    
    try {
      console.log('- Testing llama3.2...');
      const res = await pipeline.run('hi', 'text', null, 'llama3.2');
      console.log('  - Success! Length:', res.explanation.length);
    } catch (e) {
      console.error('  - Local model test failed:', e.message);
    }
  } else {
    console.error('  - ERROR: Ollama is NOT running or unreachable at 127.0.0.1:11434');
  }

  // 2. Check Gemini
  console.log('\n[2/3] Checking Gemini...');
  try {
    const res = await pipeline.run('hi', 'text', null, 'gemini');
    console.log('  - Success! Length:', res.explanation.length);
  } catch (e) {
    console.error('  - Gemini test failed:', e.message);
  }

  // 3. Check Hugging Face
  console.log('\n[3/3] Checking Hugging Face...');
  try {
    const res = await pipeline.run('hi', 'text', null, 'hf-qwen2.5');
    console.log('  - Success! Length:', res.explanation.length);
  } catch (e) {
    console.error('  - Hugging Face test failed:', e.message);
  }

  console.log('\n=== DIAGNOSTIC COMPLETE ===');
}

diagnose().catch(console.error);
