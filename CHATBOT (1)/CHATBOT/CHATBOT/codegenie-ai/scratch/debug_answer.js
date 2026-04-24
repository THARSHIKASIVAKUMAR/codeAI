const { run } = require('../ai-engine/pipelines/generation.pipeline.js');

async function debugGeneration() {
  const prompt = "Explain how to use React hooks and show a small example of useState in a file called App.jsx";
  console.log(`PROMPT: ${prompt}\n`);

  try {
    const result = await run(prompt, 'javascript', '', 'gemini-2.0-flash', 0.7, 1024);
    console.log('--- EXPLANATION ---');
    console.log(result.explanation);
    console.log('\n--- FILES ---');
    result.files.forEach((f, i) => {
      console.log(`[${i}] ${f.filename} (${f.language}):`);
      console.log(f.code.substring(0, 100) + '...');
    });
  } catch (e) {
    console.error('ERROR:', e.message);
  }
}

debugGeneration();
