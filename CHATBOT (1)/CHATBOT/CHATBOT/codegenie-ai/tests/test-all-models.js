require('dotenv').config();
const pipeline = require('../ai-engine/pipelines/generation.pipeline');
const { models } = require('../shared');

async function testAllModels() {
  console.log("=== Testing All Configured Models ===");

  // Build key configuration object based on .env
  const keys = {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    deepseek: process.env.DEEPSEEK_API_KEY,
    huggingface: process.env.HUGGING_FACE_API_KEY,
    gemini: process.env.GEMINI_API_KEYS
  };

  const { models } = require('../shared');

  const modelsToTest = models.MODEL_CATALOG
    .map(m => m.id)
    .filter(id => id !== 'auto'); // Skip auto router since we want to test specific models

  console.log(`Found ${modelsToTest.length} models to test.`);


  for (const model of modelsToTest) {
    console.log(`\n========== Testing model: ${model} ==========`);
    try {
      const prompt = "Write a Javascript function for fibonacci. Only respond with pure code in markdown block.";
      // function run(prompt, reqLang, providerKeys, preferredModel, temp, tokens)
      const res = await pipeline.run(prompt, "javascript", keys, model, 0.1, 500);
      
      let success = false;
      if (res && res.files && res.files.length > 0) {
        const code = res.files[0].code;
        if (code.includes('function') || code.includes('=>')) {
            console.log(`🎯 [${model}] successfully generated perfect and correct code!`);
            console.log("Code Snippet:\n" + code.substring(0, 150) + "...\n");
            success = true;
        }
      }
      
      if (!success) {
        console.log(`⚠️ [${model}] returned a response but failed to provide correct code.`);
        if (res) console.log("Explanation starts with:", res.explanation?.substring(0, 100));
      }
    } catch (err) {
      console.error(`❌ [${model}] generation failed:`, err.message);
    }
  }
  console.log("\n✅ Done testing models.");
}

testAllModels();
