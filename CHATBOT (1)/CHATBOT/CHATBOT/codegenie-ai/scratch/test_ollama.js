const { isOllamaOnline, getInstalledOllamaModelNames } = require('../ai-engine/pipelines/generation.pipeline.js');

async function test() {
  console.log('Checking Ollama connection...');
  const online = await isOllamaOnline();
  console.log('Ollama Online:', online);

  if (online) {
    const models = await getInstalledOllamaModelNames();
    console.log('Installed Models:', Array.from(models));

    console.log('\n--- Testing llama3.2 Generation ---');
    try {
      const { run } = require('../ai-engine/pipelines/generation.pipeline.js');
      const result = await run('Write a hello world function in python', 'python', '', 'llama3.2', 0.7, 512);
      console.log('Generation SUCCESS');
      console.log('Filename:', result.filename);
      console.log('Explanation:', result.explanation.substring(0, 100) + '...');
      console.log('Code Snippet:\n', result.code.substring(0, 100) + '...');
    } catch (e) {
      console.error('Generation FAILED:', e.message);
    }
  } else {
    console.error('Ollama is OFFLINE. Please run "ollama serve" in another terminal.');
  }
}

test();
