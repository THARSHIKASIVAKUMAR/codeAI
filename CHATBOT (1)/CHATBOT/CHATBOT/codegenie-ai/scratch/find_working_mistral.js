require('dotenv').config();

const models = [
  'mistralai/Mistral-7B-Instruct-v0.3',
  'mistralai/Mistral-7B-Instruct-v0.2',
  'mistralai/Mistral-7B-Instruct-v0.1',
  'mistralai/Mixtral-8x7B-Instruct-v0.1',
  'mistralai/Mixtral-8x22B-Instruct-v0.1',
  'mistralai/Mistral-Nemo-Instruct-v1',
  'HuggingFaceH4/zephyr-7b-beta',
  'mistralai/Mistral-7B-v0.3', // base model
];

async function findWorkingModel() {
  const apiKey = process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY;
  const url = 'https://router.huggingface.co/v1/chat/completions';

  for (const model of models) {
    console.log(`Checking: ${model}...`);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: 'user', content: 'hi' }],
          max_tokens: 5
        })
      });

      const data = await response.json();
      if (response.ok) {
        console.log(`✅ FOUND working model: ${model}`);
        process.exit(0);
      } else {
        console.log(`❌ Failed (${model}): ${data.error?.message || response.statusText}`);
      }
    } catch (err) {
      console.log(`❌ Error (${model}): ${err.message}`);
    }
  }
  console.log("No working Mistral variants found on current router.");
}

findWorkingModel();
