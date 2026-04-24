const vm = require('vm');

module.exports = {
  run: async (code, language) => {
    // We only support mock JS execution for now
    if (language && !['js', 'javascript'].includes(language.toLowerCase())) {
      return { success: false, error: `Sandbox currently only supports JavaScript. Received: ${language}` };
    }

    try {
      let output = [];
      const sandbox = {
        console: {
          log: (...args) => output.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
          error: (...args) => output.push('[ERROR] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
          warn: (...args) => output.push('[WARN] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
        },
        setTimeout: setTimeout,
        Math: Math,
        Date: Date,
        process: { env: {} }
      };

      const context = vm.createContext(sandbox);
      const startTime = process.hrtime();
      
      // Safely evaluate
      const script = new vm.Script(code);
      const result = script.runInContext(context, { timeout: 2000 });
      
      const diff = process.hrtime(startTime);
      const executionTime = `${(diff[0] * 1000 + diff[1] / 1e6).toFixed(2)}ms`;

      if (output.length === 0 && result !== undefined) {
        output.push(typeof result === 'object' ? JSON.stringify(result) : String(result));
      }

      return {
        success: true,
        output: output.join('\n') || 'Executed successfully (no output)',
        executionTime
      };

    } catch (error) {
      return {
        success: false,
        error: error.message || String(error)
      };
    }
  }
};
