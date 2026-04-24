/**
 * CodeGenie AI — Cross-Platform Launcher
 * Fixes for Windows:
 *   - Uses `shell: true` with plain 'npm' (not 'npm.cmd') so Windows finds it correctly
 *   - Does NOT check sub-packages for node_modules (root workspace install covers them)
 *   - Proper SIGINT handling for graceful shutdown
 */

const { spawn, execSync } = require('child_process');
const fs   = require('fs');
const path = require('path');
const os   = require('os');
const http = require('http');

const IS_WIN = os.platform() === 'win32';

// On Windows: always use shell:true + plain 'npm' — avoids EINVAL with npm.cmd
const NPM   = 'npm';
const SHELL = true;

const C = {
  reset:   '\x1b[0m',
  cyan:    '\x1b[36m',
  blue:    '\x1b[34m',
  green:   '\x1b[32m',
  yellow:  '\x1b[33m',
  magenta: '\x1b[35m',
  red:     '\x1b[31m',
  dim:     '\x1b[2m',
};

console.clear();
console.log(`${C.cyan}
    ██████╗ ██████╗ ██████╗ ███████╗ ██████╗ ███████╗███╗   ██╗██╗███████╗
    ██╔════╝██╔═══██╗██╔══██╗██╔════╝██╔════╝ ██╔════╝████╗  ██║██║██╔════╝
    ██║     ██║   ██║██║  ██║█████╗  ██║  ███╗█████╗  ██╔██╗ ██║██║█████╗
    ██║     ██║   ██║██║  ██║██╔══╝  ██║   ██║██╔══╝  ██║╚██╗██║██║██╔══╝
    ╚██████╗╚██████╔╝██████╔╝███████╗╚██████╔╝███████╗██║ ╚████║██║███████╗
     ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝╚═╝╚══════╝

    🤖 CODEGENIE AI — PLATFORM LAUNCHER v3.0
    =========================================
    Starting secure AI engine...${C.reset}
`);

// ─── 1. Dependency Validation ─────────────────────────────────────────────────
const validateEnvironment = () => {
  console.log(`${C.dim}🔍 Validating environment...${C.reset}`);

  // Only check root node_modules — workspaces link everything from there
  const rootModules = path.join(__dirname, 'node_modules');
  if (!fs.existsSync(rootModules)) {
    console.log(`${C.yellow}📦 Root node_modules missing. Running npm install...${C.reset}`);
    try {
      execSync('npm install', { cwd: __dirname, stdio: 'inherit', shell: true });
      console.log(`${C.green}✅ Dependencies installed.${C.reset}`);
    } catch (err) {
      console.error(`${C.red}❌ npm install failed: ${err.message}${C.reset}`);
      console.error(`${C.yellow}   → Please run 'npm install' manually in the project root, then retry.${C.reset}`);
      process.exit(1);
    }
  }

  // Check server node_modules
  const serverModules = path.join(__dirname, 'server', 'node_modules');
  if (!fs.existsSync(serverModules)) {
    console.log(`${C.yellow}📦 Server node_modules missing. Running npm install in server/...${C.reset}`);
    try {
      execSync('npm install', { cwd: path.join(__dirname, 'server'), stdio: 'inherit', shell: true });
    } catch (err) {
      console.warn(`${C.yellow}⚠️  Server install warning: ${err.message}${C.reset}`);
    }
  }

  // Check client node_modules
  const clientModules = path.join(__dirname, 'client', 'node_modules');
  if (!fs.existsSync(clientModules)) {
    console.log(`${C.yellow}📦 Client node_modules missing. Running npm install in client/...${C.reset}`);
    try {
      execSync('npm install', { cwd: path.join(__dirname, 'client'), stdio: 'inherit', shell: true });
    } catch (err) {
      console.warn(`${C.yellow}⚠️  Client install warning: ${err.message}${C.reset}`);
    }
  }

  console.log(`${C.green}✅ Environment validated.${C.reset}`);
};

// ─── 2. Port Check ────────────────────────────────────────────────────────────
const isPortInUse = (port) => new Promise((resolve) => {
  const s = http.createServer();
  s.once('error', (e) => resolve(e.code === 'EADDRINUSE'));
  s.once('listening', () => { s.close(); resolve(false); });
  s.listen(port);
});

// ─── 3. Start a Service ───────────────────────────────────────────────────────
const startService = (name, args, color, cwd, readyPhrase, onReady) => {
  console.log(`${color}[${name}] Starting...${C.reset}`);

  // On Windows with shell:true, pass the whole command as a string to avoid DEP0190
  const command = `npm ${args.join(' ')}`;

  const child = spawn(command, [], {
    cwd,
    shell: SHELL,
    env: { ...process.env, FORCE_COLOR: '1' },
  });

  let isReady = false;

  child.stdout.on('data', (data) => {
    const output = data.toString().trimEnd();
    if (!output) return;
    output.split('\n').forEach(line => {
      if (line.trim()) console.log(`${color}[${name}]${C.reset} ${line}`);
    });
    if (readyPhrase && !isReady && output.includes(readyPhrase)) {
      isReady = true;
      if (onReady) onReady();
    }
  });

  child.stderr.on('data', (data) => {
    const line = data.toString().trimEnd();
    // Filter noisy but harmless Vite / dotenv debug lines
    if (!line || line.includes('Debugger attached') || line.includes('ExperimentalWarning')) return;
    console.log(`${C.red}[${name} ERR]${C.reset} ${line}`);
  });

  child.on('close', (code) => {
    if (code !== 0 && code !== null) {
      console.log(`${C.red}[${name}] Exited with code ${code}${C.reset}`);
    }
  });

  child.on('error', (err) => {
    console.error(`${C.red}[${name}] Spawn error: ${err.message}${C.reset}`);
  });

  return child;
};

// ─── 4. Open Browser ──────────────────────────────────────────────────────────
const openBrowser = (url) => {
  const cmd = IS_WIN ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  try { execSync(cmd, { shell: true }); } catch (_) {}
};

// ─── 5. Main Boot ─────────────────────────────────────────────────────────────
const boot = async () => {
  try {
    validateEnvironment();

    const port3000InUse = await isPortInUse(3000);
    if (port3000InUse) {
      console.log(`${C.yellow}⚠️  Port 3000 already in use — backend may already be running.${C.reset}`);
      // Don't exit — just skip starting the server; the existing one is probably fine.
    }

    let serverProcess = null;
    if (!port3000InUse) {
      serverProcess = startService(
        'SERVER',
        ['run', 'dev'],
        C.magenta,
        path.join(__dirname, 'server'),
        'CodeGenie Backend running'
      );
    } else {
      console.log(`${C.dim}[SERVER] Using existing backend on :3000${C.reset}`);
    }

    // Small delay before starting client so server can bind
    await new Promise(r => setTimeout(r, 1500));

    const clientProcess = startService(
      'CLIENT',
      ['run', 'dev'],
      C.blue,
      path.join(__dirname, 'client'),
      'Local:',
      () => {
        console.log(`\n${C.green}🚀 ALL SYSTEMS OPERATIONAL — Launching browser...${C.reset}\n`);
        setTimeout(() => openBrowser('http://localhost:5173'), 800);
      }
    );

    // ── Graceful shutdown ───────────────────────────────────────────────────
    const shutdown = (sig) => {
      console.log(`\n${C.yellow}🛑 Received ${sig}. Shutting down CodeGenie...${C.reset}`);
      const killProcess = (proc) => {
        if (!proc) return;
        try {
          if (IS_WIN && proc.pid) {
            execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' });
          } else {
            proc.kill();
          }
        } catch (_) {}
      };
      killProcess(serverProcess);
      killProcess(clientProcess);
      setTimeout(() => {
        console.log(`${C.green}✅ Goodbye.${C.reset}`);
        process.exit(0);
      }, 600);
    };

    process.on('SIGINT',  () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    // Windows Ctrl+C
    if (IS_WIN) {
      process.on('SIGHUP', () => shutdown('SIGHUP'));
    }

  } catch (err) {
    console.error(`${C.red}🔥 CRITICAL FAILURE: ${err.message}${C.reset}`);
    console.error(err.stack);
    process.exit(1);
  }
};

boot();
