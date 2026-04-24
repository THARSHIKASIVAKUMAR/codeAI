require('dotenv').config();
const pipeline = require('../ai-engine/pipelines/generation.pipeline');

async function testGemma3() {
  console.log("=== Testing Gemma 3 Models via Pipeline ===");

  const keys = {
    gemini: process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY
  };

  const modelsToTest = ['gemma-3-4b-it', 'gemma-3-27b-it'];

  for (const modelId of modelsToTest) {
    console.log(`\n========== Testing model: ${modelId} ==========`);
    try {
      const prompt = "Write a one-line Javascript function to reverse a string. Only respond with pure code in markdown block.";
      const res = await pipeline.run(prompt, "javascript", keys, modelId, 0.1, 100);
      
      if (res && res.files && res.files.length > 0) {
        console.log(`🎯 [${modelId}] successfully generated code!`);
        console.log("Code:", res.files[0].code);
      } else {
        console.log(`⚠️ [${modelId}] failed to provide code.`);
        console.log("Response:", JSON.stringify(res, null, 2));
      }
    } catch (err) {
      console.error(`❌ [${modelId}] pipeline error:`, err.message);
    }
  }
  console.log("\n✅ Done testing Gemma 3.");
}

testGemma3();
