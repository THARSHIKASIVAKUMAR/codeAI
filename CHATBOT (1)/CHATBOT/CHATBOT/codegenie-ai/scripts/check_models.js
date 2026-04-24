/**
 * CodeGenie AI - Model Verification & Download Specialist
 * This script performs a deep diagnostic, downloads missing priority models,
 * and tests actual code generation against the models.
 */
require('dotenv').config();
// We're using native fetch available in Node.js 18+

// List of priority models to ensure are downloaded
const PRIORITY_OLLAMA_MODELS = ['qwen2.5-coder', 'llama3.2'];

const TEST_PROMPT = "Write a one-line JavaScript function to sum an array of numbers, inside a javascript markdown block.";

async function pullOllamaModel(modelName) {
  console.log(`\n⏳ Downloading ${modelName} via Ollama... This may take a while.`);
  try {
    const res = await fetch('http://127.0.0.1:11434/api/pull', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName })
    });
    // This is a streaming response, we can just wait for it to finish
    if (!res.ok) {
      console.log(`❌ Failed to start download for ${modelName}:`, await res.text());
      return false;
    }
    // Consume the stream
    const reader = res.body;
    // fetch body is a ReadableStream in some envs or just a readable in node-fetch
    if (reader && reader.on) {
      await new Promise((resolve, reject) => {
        reader.on('data', () => { });
        reader.on('end', resolve);
        reader.on('error', reject);
      });
    } else {
      await res.text(); // just consume it
    }
    console.log(`✅ Successfully downloaded ${modelName}.`);
    return true;
  } catch (e) {
    console.log(`❌ Error downloading ${modelName}:`, e.message);
    return false;
  }
}

async function checkOllama() {
  console.log('🔍 Checking Ollama (Local)...');
  try {
    const tagsRes = await fetch('http://127.0.0.1:11434/api/tags');
    if (!tagsRes.ok) {
      console.log('❌ Ollama responded with error:', tagsRes.status);
      return;
    }
    const data = await tagsRes.json();
    console.log('✅ Ollama is ONLINE');

    const installedNames = data.models.map(m => m.name.split(':')[0].toLowerCase());
    console.log(`📦 Installed Models: ${installedNames.join(', ')}`);

    for (const target of PRIORITY_OLLAMA_MODELS) {
      if (!installedNames.includes(target)) {
        await pullOllamaModel(target);
      }
    }

    // Test Code Generation on all installed models
    for (const testModel of installedNames) {
      console.log(`\n🧪 Testing code generation with Ollama model: ${testModel}...`);

      const genRes = await fetch('http://127.0.0.1:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: testModel,
          messages: [{ role: 'user', content: TEST_PROMPT }],
          stream: false,
          options: { temperature: 0.1 }
        })
      });

      if (genRes.ok) {
        const genData = await genRes.json();
        const output = genData.message?.content || '';
        if (output.includes('```javascript') || output.includes('```js') || output.includes('=>')) {
          console.log(`✅ ${testModel} successfully generated code!`);
        } else {
          console.log(`⚠️ ${testModel} responded, but code format is uncertain:\n`, output.substring(0, 100));
        }
      } else {
        console.log(`❌ Code generation failed on ${testModel}:`, await genRes.text());
      }
    }

  } catch (e) {
    console.log('❌ Ollama is OFFLINE. (Run "ollama serve" to start)', e.message);
  }
}

async function checkGemini() {
  console.log('\n🔍 Checking Gemini (Cloud)...');
  const keys = process.env.GEMINI_API_KEYS || '';
  if (!keys) {
    console.log('⚠️ No Gemini API keys found in .env');
    return;
  }
  const firstKey = keys.split(',')[0];
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${firstKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: TEST_PROMPT }] }] })
    });
    if (res.ok) {
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      console.log('✅ Gemini API is ONLINE and Key is VALID');
      if (text.includes('```')) {
        console.log('✅ Gemini successfully generated code blocks.');
      } else {
        console.log('⚠️ Gemini responded, but code block format was not strictly matched.');
      }
    } else {
      const err = await res.json();
      console.log('❌ Gemini API Error:', err.error?.message || res.statusText);
    }
  } catch (e) {
    console.log('❌ Gemini Connectivity Error:', e.message);
  }
}

async function runDiagnostics() {
  console.log('🚀 --- CODEGENIE AI DIAGNOSTICS & DOWNLOADS --- 🚀\n');
  await checkOllama();
  await checkGemini();
  console.log('\n✨ Diagnostics & Integrity Check Complete.');
}

runDiagnostics();
