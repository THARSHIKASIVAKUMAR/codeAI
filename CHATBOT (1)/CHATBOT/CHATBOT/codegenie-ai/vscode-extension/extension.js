const vscode = require('vscode');
const SidebarProvider = require('./SidebarProvider');

let statusBarItem;
let sidebarProvider;

function activate(context) {
  // ── Sidebar ──────────────────────────────────────────────────────────────
  sidebarProvider = new SidebarProvider(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('codegenie-sidebar', sidebarProvider, {
      webviewOptions: { retainContextWhenHidden: true }
    })
  );

  // ── Load stored settings & send to sidebar on ready ──────────────────────
  sidebarProvider.onReady = () => {
    sidebarProvider.sendMessage({
      type: 'LOAD_SETTINGS',
      apiKey:       context.globalState.get('cg_apikey', ''),
      model:        context.globalState.get('cg_model', 'gemini'),
      temperature:  context.globalState.get('cg_temp', 0.7),
      maxTokens:    context.globalState.get('cg_max_tokens', 2048),
      systemPrompt: context.globalState.get('cg_system_prompt', ''),
      showCtxBar:   context.globalState.get('cg_show_ctx', true)
    });
  };
  // ── Status Bar ────────────────────────────────────────────────────────────
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.text = '$(sparkle) CodeGenie AI';
  statusBarItem.tooltip = 'CodeGenie AI is active';
  statusBarItem.command = 'workbench.view.extension.codegenie-explorer';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  // ── Helper: get selected text from active editor ──────────────────────────
  const getSelection = () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return null;
    const selection = editor.selection;
    const text = editor.document.getText(selection);
    if (!text.trim()) {
      vscode.window.showWarningMessage('CodeGenie: Please select some code first.');
      return null;
    }
    return {
      text,
      filename: vscode.workspace.asRelativePath(editor.document.uri),
      language: editor.document.languageId
    };
  };

  // ── Helper: send command to sidebar ──────────────────────────────────────
  const fireCommand = (commandType, label) => {
    const sel = getSelection();
    if (!sel) return;
    // Open the sidebar first
    vscode.commands.executeCommand('workbench.view.extension.codegenie-explorer');
    // Short delay to let the view mount before posting message
    setTimeout(() => {
      sidebarProvider.sendMessage({
        type: 'COMMAND',
        command: commandType,
        text: sel.text,
        filename: sel.filename,
        language: sel.language
      });
    }, 300);
  };

  // ── Commands ─────────────────────────────────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand('codegenie.explainCode',  () => fireCommand('EXPLAIN',   'Explain')),
    vscode.commands.registerCommand('codegenie.fixCode',      () => fireCommand('FIX',       'Fix')),
    vscode.commands.registerCommand('codegenie.addTests',     () => fireCommand('TESTS',     'Add Tests')),
    vscode.commands.registerCommand('codegenie.refactorCode', () => fireCommand('REFACTOR',  'Refactor')),
    vscode.commands.registerCommand('codegenie.generateDocs', () => fireCommand('DOCS',      'Generate Docs'))
  );

  // ── Active Editor Watcher ─────────────────────────────────────────────────
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(() => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        statusBarItem.text = `$(sparkle) CodeGenie AI`;
      }
    })
  );

  console.log('✅ CodeGenie AI extension is now active!');
}

function deactivate() {
  if (statusBarItem) statusBarItem.dispose();
}

module.exports = { activate, deactivate };
