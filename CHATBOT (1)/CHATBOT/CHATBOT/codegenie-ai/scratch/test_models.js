const crypto = require('crypto');

const _K = '988f58cc0e277b4ad0789e9e205835c86cd96eabdc5a56f64d3bacfac6495545';
const _I = 'da423f48607ae971ea9caed430b3cd92';
function _d(e) {
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(_K, 'hex'), Buffer.from(_I, 'hex'));
  let d = decipher.update(e, 'hex', 'utf8');
  d += decipher.final('utf8');
  return d;
}

const GEMINI_API_KEYS = _d('3182ea112a7185fdff39be750e922e09b4f34193addffbbdfc1bf822dcd3a13d5fbb6a56c16436d94d44bc83cb57b9e215f33085c8300d9a7d7acb0a8621f5551e36373c348bc0bedd1c334d3ef1fbb7a9cdbaa0731239a54559106fd94e5dcd77d55389cbbddd715f64a1f8708f8f3728dff90f2c66feb341dda93162fe2dc2087183405f4ab222892bfb242afd90ca90ce19ce1f9e8eedd83256d050f434c0').split(',');
const HF_KEY = _d('2038c8a4dd1030e91b4c58a2b3e842bf095e902d01da8046d1f223bbb818f787cb47ff87bf5d182bdf07f2febdb0863f');

async function testGemini(model) {
  const actualModel = model === 'gemini-pro' ? 'gemini-2.0-pro-exp' : 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${actualModel}:generateContent?key=${GEMINI_API_KEYS[0]}`;
  console.log(`Testing ${actualModel}...`);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Write a simple loop in JS" }] }],
        systemInstruction: {
          parts: [{ text: "You are an expert coder." }]
        }
      })
    });
    const data = await res.json();
    if (data.error) console.error(`[ERROR] ${actualModel}:`, data.error);
    else console.log(`[SUCCESS] ${actualModel}:`, !!data.candidates);
  } catch (e) {
    console.error(`[FATAL] ${actualModel}:`, e.message);
  }
}

async function testHF(model) {
  let actualModel = model;
  if(model === 'hf-deepseek') actualModel = 'deepseek-ai/DeepSeek-R1';
  const url = `https://router.huggingface.co/v1/chat/completions`;
  console.log(`Testing ${actualModel} on HF...`);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${HF_KEY}` },
      body: JSON.stringify({
        model: actualModel,
        messages: [{role: 'user', content: 'Write a simple JS loop'}]
      })
    });
    const data = await res.json();
    if (data.error) console.error(`[ERROR] ${actualModel}:`, data.error);
    else console.log(`[SUCCESS] ${actualModel}:`, !!data.choices);
  } catch (e) {
    console.error(`[FATAL] ${actualModel}:`, e.message);
  }
}

async function run() {
  await testGemini('gemini-flash');
  await testGemini('gemini-pro');
  await testHF('hf-deepseek');
}
run();
