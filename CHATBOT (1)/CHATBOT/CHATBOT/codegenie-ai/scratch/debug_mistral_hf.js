require('dotenv').config();

async function testMistralStreaming() {
  const apiKey = process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY;
  if (!apiKey) {
    console.error("HF API Key missing");
    return;
  }

  const model = 'mistralai/Mistral-7B-Instruct-v0.3';
  const url = 'https://router.huggingface.co/v1/chat/completions';

  console.log(`Testing Mistral Streaming: ${model}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [{ role: 'user', content: 'Hello' }],
      stream: true,
      max_tokens: 10
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    console.log("Error Response:", JSON.stringify(err, null, 2));
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    console.log("Chunk:", chunk);
  }
}

testMistralStreaming();
