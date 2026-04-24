const http = require('http');

function post(path, data) {
  return new Promise((resolve) => {
    const body = JSON.stringify(data);
    const req = http.request({
      host: 'localhost', port: 3000, path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    }, (res) => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(buf) }); }
        catch (_) { resolve({ status: res.statusCode, body: { raw: buf } }); }
      });
    });
    req.on('error', (e) => resolve({ status: 0, body: { error: e.message } }));
    req.write(body);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(buf) }); }
        catch (_) { resolve({ status: res.statusCode, body: { raw: buf } }); }
      });
    }).on('error', (e) => resolve({ status: 0, body: { error: e.message } }));
  });
}

const SEP = '─'.repeat(60);

(async () => {
  console.log(`\n${SEP}`);
  console.log('  CodeGenie AI — End-to-End Verification');
  console.log(`${SEP}\n`);

  // ── 1. Health ────────────────────────────────────────────────
  const health = await get('/api/health');
  const ok = (b) => b ? '✅' : '❌';
  console.log(`${ok(health.status === 200)} [1] GET /api/health`);
  console.log(`      status   : ${health.body.status}`);
  console.log(`      engine   : ${health.body.engine}`);
  console.log(`      database : ${health.body.database}`);

  // ── 2. Register ──────────────────────────────────────────────
  const reg = await post('/api/auth/register', {
    username: 'TestUser', email: 'test@codegenie.ai', password: 'password123'
  });
  const regOk = reg.status === 201;
  console.log(`\n${ok(regOk)} [2] POST /api/auth/register → HTTP ${reg.status}`);
  if (regOk) console.log(`      user     : ${reg.body.data?.user?.email}`);
  else       console.log(`      error    : ${reg.body.message}`);

  // ── 3. Login ─────────────────────────────────────────────────
  const login = await post('/api/auth/login', {
    email: 'test@codegenie.ai', password: 'password123'
  });
  const loginOk = login.status === 200;
  console.log(`\n${ok(loginOk)} [3] POST /api/auth/login → HTTP ${login.status}`);
  if (loginOk) console.log(`      token    : ${(login.body.token || '').substring(0, 40)}...`);
  else         console.log(`      error    : ${login.body.message}`);

  // ── 4. Code Generation ───────────────────────────────────────
  console.log(`\n⏳ [4] POST /api/code/generate (may take 10-20s for cloud failover)...`);
  const gen = await post('/api/code/generate', {
    prompt: 'Write a hello world function in Python with a docstring',
    language: 'python', model: 'gemini', temperature: 0.5, maxTokens: 512
  });
  const genOk = gen.status === 200 && gen.body.code;
  console.log(`${ok(genOk)} [4] Code Generation → HTTP ${gen.status}`);
  if (genOk) {
    const r = gen.body.code;
    const files = r.files || [];
    const isError = r.isError;
    console.log(`      model    : ${r.isFallback ? 'Smart-Failover (HF)' : 'Gemini'}`);
    console.log(`      is_error : ${isError ? 'YES ⚠️' : 'NO'}`);
    console.log(`      files    : ${files.length}`);
    if (files.length > 0) {
      files.forEach((f, i) => {
        console.log(`      file[${i}]  : ${f.filename} (${f.language})`);
        // Show first 3 lines of generated code
        const lines = (f.code || '').split('\n').slice(0, 4);
        lines.forEach(l => console.log(`               ${l}`));
        if ((f.code || '').split('\n').length > 4) console.log(`               ...`);
      });
    }
    // Show stripped explanation preview
    const expText = (r.explanation || '').replace(/<[^>]+>/g, '').substring(0, 120);
    console.log(`      explain  : ${expText}...`);
  } else {
    console.log(`      error    : ${JSON.stringify(gen.body).substring(0, 200)}`);
  }

  // ── 5. Ollama Models ─────────────────────────────────────────
  const models = await get('/api/code/models');
  const modelsOk = models.status === 200;
  console.log(`\n${ok(modelsOk)} [5] GET /api/code/models → HTTP ${models.status}`);
  const mlist = models.body.models || [];
  if (mlist.length > 0) {
    mlist.forEach(m => console.log(`      📦 ${m.name}`));
  } else {
    console.log(`      (no local Ollama models installed — start Ollama to enable local inference)`);
  }

  // ── Summary ──────────────────────────────────────────────────
  const pass = [health.status===200, regOk, loginOk, genOk, modelsOk].filter(Boolean).length;
  console.log(`\n${SEP}`);
  console.log(`  Result: ${pass}/5 checks passed`);
  if (pass === 5) {
    console.log('  🚀 ALL SYSTEMS OPERATIONAL');
  } else {
    console.log('  ⚠️  Some checks failed — review output above');
  }
  console.log(`${SEP}\n`);
})();
