const { execSync, spawn } = require('child_process');
const { models } = require('../shared');

/**
 * Sequential Puller for Ollama Models
 * Ensures all models in the canonical list are local and ready.
 */
async function run() {
  const modelList = Array.from(models.OLLAMA_MODELS);
  console.log(`\n🚀 CodeGenie Model Sync Started`);
  console.log(`Targeting: ${modelList.join(', ')}\n`);

  for (const model of modelList) {
    console.log(`[Sync] Checking ${model}...`);
    try {
      // Check if already present
      const installed = execSync('ollama list').toString();
      if (installed.toLowerCase().includes(model.toLowerCase())) {
        console.log(`[Sync] ✅ ${model} already installed. Skipping pull.\n`);
        continue;
      }

      console.log(`[Sync] 📥 Pulling ${model}... (this may take several minutes)`);
      
      await new Promise((resolve, reject) => {
        const pull = spawn('ollama', ['pull', model], { stdio: 'inherit' });
        pull.on('close', (code) => {
          if (code === 0) {
            console.log(`\n[Sync] ✅ ${model} pulled successfully!\n`);
            resolve();
          } else {
            reject(new Error(`Ollama pull failed with code ${code}`));
          }
        });
      });
    } catch (err) {
      console.error(`\n[Sync] ❌ Failed to sync ${model}: ${err.message}\n`);
    }
  }

  console.log(`✨ Model Sync Complete!`);
}

run();
