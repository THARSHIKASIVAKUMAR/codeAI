require('dotenv').config();

const TEST_PROMPT = "Write a one-line JavaScript function to sum an array of numbers, inside a javascript markdown block.";

async function checkGemini() {
  console.log('\n🔍 Checking Gemini (Cloud)...');
  const keys = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
  if (!keys) {
    console.log('⚠️ No Gemini API keys found in .env');
    return;
  }
  const firstKey = keys.split(',')[0];
  
  // Test multiple models
  const modelsToTest = ['gemini-flash-latest', 'gemini-pro-latest', 'gemini-2.0-flash', 'gemini-3-flash-preview'];
  
  for (const model of modelsToTest) {
    console.log(`\n🧪 Testing model: ${model}...`);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${firstKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: TEST_PROMPT }] }] })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        console.log(`✅ ${model} API is ONLINE and Key is VALID`);
        if (text.includes('```')) {
          console.log(`✅ ${model} successfully generated code blocks.`);
        } else {
          console.log(`⚠️ ${model} responded, but code block format was not strictly matched.`);
        }
      } else {
        const err = await res.json();
        console.log(`❌ ${model} API Error:`, err.error?.message || res.statusText);
      }
    } catch (e) {
      console.log(`❌ ${model} Connectivity Error:`, e.message);
    }
  }
}

checkGemini();
