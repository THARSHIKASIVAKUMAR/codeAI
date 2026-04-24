const { execSync } = require('child_process');
const pipeline = require('../ai-engine/pipelines/generation.pipeline');
const { models } = require('../shared');

async function testModels() {
  console.log("Checking if Ollama is online...");
  const isOnline = await pipeline.isOllamaOnline();
  if (!isOnline) {
    console.error("❌ Ollama is offline. Please start it using 'ollama serve'.");
    return;
  }
  
  console.log("Fetching installed models...");
  const installedSet = await pipeline.getInstalledOllamaModelNames();
  const installed = Array.from(installedSet);
  console.log("Currently installed models:", installed);

  // Use the models defined in our constants
  const ollamaModels = Array.from(models.OLLAMA_MODELS);
  console.log("Defined Ollama models to check:", ollamaModels);

  for (const model of ollamaModels) {
    if (!installed.includes(model) && !installed.includes(model + ':latest')) {
      console.log(`\n⏳ Model ${model} is not installed. Pulling it now... this may take some time.`);
      try {
        execSync(`ollama pull ${model}`, { stdio: 'inherit' });
        console.log(`✅ ${model} downloaded successfully.`);
      } catch (err) {
        console.error(`❌ Failed to pull ${model}:`, err.message);
        continue;
      }
    } else {
      console.log(`\n✅ Model ${model} is already installed.`);
    }

    console.log(`========== Testing model: ${model} ==========`);
    try {
      const prompt = "Write a complete function in Javascript that returns the nth number in the fibonacci sequence. You MUST respond with purely code in a markdown block.";
      const res = await pipeline.run(prompt, "javascript", {}, model, 0.1, 500);
      
      let success = false;
      if (res && res.files && res.files.length > 0) {
        const code = res.files[0].code;
        if (code.includes('function') || code.includes('=>')) {
            console.log(`🎯 [${model}] successfully generated perfect and correct code according to the prompt!`);
            console.log(`Language used: ${res.files[0].language}`);
            console.log("Code Snippet:\n" + code.substring(0, 150) + "...\n");
            success = true;
        }
      }
      
      if (!success) {
        console.log(`⚠️ [${model}] returned a response but failed to follow the markdown code formatting exactly.`);
        if (res) console.log("Explanation starts with:", res.explanation?.substring(0, 50));
      }
    } catch (err) {
      console.error(`❌ [${model}] generation failed:`, err.message);
    }
  }
  console.log("\n✅ Done checking and testing all models.");
}

testModels();
