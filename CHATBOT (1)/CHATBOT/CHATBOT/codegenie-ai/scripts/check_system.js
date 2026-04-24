/**
 * CodeGenie-AI System Diagnostic Tool
 * Run with: node scripts/check_system.js
 */

const path = require('path');
const fs = require('fs');

console.log('--- 🔍 CODEGENIE-AI DIAGNOSTICS ---\n');

// 1. Check Monorepo Paths
const ROOT = path.resolve(__dirname, '..');
const packages = ['client', 'server', 'ai-engine', 'sandbox', 'shared'];
console.log('📂 Monorepo Structure:');
packages.forEach(pkg => {
  const exists = fs.existsSync(path.join(ROOT, pkg));
  console.log(`${exists ? '✅' : '❌'} ${pkg.padEnd(10)} [${path.join(ROOT, pkg)}]`);
});

// 2. Check Sandbox Architecture
console.log('\n🏗️  Architecture Audit:');
const sandboxIdx = fs.existsSync(path.join(ROOT, 'sandbox', 'index.js'));
const pathResolver = fs.existsSync(path.join(ROOT, 'shared', 'path-resolver.js'));
console.log(`${sandboxIdx ? '✅' : '❌'} Sandbox Entry Point (index.js)`);
console.log(`${pathResolver ? '✅' : '❌'} Global Path Resolver (path-resolver.js)`);

// 3. Runtime Check (require simulation)
console.log('\n🔗 Connectivity Test:');
try {
  require('../shared/path-resolver');
  console.log('✅ Global Path Resolver Active');
} catch (e) {
  console.log('❌ Global Path Resolver Failed to Load');
}

try {
  const shared = require('shared');
  console.log(`✅ Shared Module: Found (${Object.keys(shared).length} exports)`);
} catch (e) {
  console.log(`❌ Shared Module: NOT FOUND (Run npm install)`);
}

// 4. External Services Check
console.log('\n🌐 Service Probing:');
const checkServices = async () => {
    // Probing Ollama
    try {
        const res = await fetch('http://127.0.0.1:11434/api/tags');
        if (res.ok) console.log('✅ Ollama: Running (127.0.0.1:11434)');
        else console.log('⚠️  Ollama: Not responding correctly');
    } catch (e) {
        console.log('❌ Ollama: Offline (Ensure "ollama serve" is running)');
    }
    
    console.log('\n--- DIAGNOSTICS COMPLETE ---');
}

checkServices();
