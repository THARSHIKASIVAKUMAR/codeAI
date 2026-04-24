const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

class SidebarProvider {
  constructor(context) {
    this._context = context;
    this._view = undefined;
  }

  resolveWebviewView(webviewView) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._context.extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // Handle messages FROM the React app
    webviewView.webview.onDidReceiveMessage(async (data) => {
      switch (data.type) {
        case 'WEBVIEW_READY':
          // Webview has fully loaded — send back stored settings
          if (this.onReady) this.onReady();
          break;

        case 'SAVE_SETTINGS':
          // Persist all settings using VS Code's proper storage API
          if (data.apiKey !== undefined)
            await this._context.globalState.update('cg_apikey', data.apiKey);
          if (data.model !== undefined)
            await this._context.globalState.update('cg_model', data.model);
          if (data.temperature !== undefined)
            await this._context.globalState.update('cg_temp', data.temperature);
          if (data.maxTokens !== undefined)
            await this._context.globalState.update('cg_max_tokens', data.maxTokens);
          if (data.systemPrompt !== undefined)
            await this._context.globalState.update('cg_system_prompt', data.systemPrompt);
          if (data.showCtxBar !== undefined)
            await this._context.globalState.update('cg_show_ctx', data.showCtxBar);

          // Confirm save back to webview
          this.sendMessage({ type: 'SETTINGS_SAVED' });
          vscode.window.showInformationMessage('CodeGenie: Settings saved.');
          break;

        case 'GET_SETTINGS':
          this.sendMessage({
            type: 'LOAD_SETTINGS',
            apiKey:       this._context.globalState.get('cg_apikey', ''),
            model:        this._context.globalState.get('cg_model', 'gemini'),
            temperature:  this._context.globalState.get('cg_temp', 0.7),
            maxTokens:    this._context.globalState.get('cg_max_tokens', 2048),
            systemPrompt: this._context.globalState.get('cg_system_prompt', ''),
            showCtxBar:   this._context.globalState.get('cg_show_ctx', true)
          });
          break;

        case 'onInfo':
          if (data.value) vscode.window.showInformationMessage(data.value);
          break;
        case 'onError':
          if (data.value) vscode.window.showErrorMessage(data.value);
          break;
        case 'WRITE_FILE':
          if (data.filename && data.code) await this._writeFile(data.filename, data.code);
          break;
        case 'READ_WORKSPACE':
          await this._readWorkspace();
          break;
        case 'REQUEST_ACTIVE_FILE':
          this._sendActiveFile();
          break;
        case 'GET_FILES_CONTENT':
          if (data.files && Array.isArray(data.files)) {
            await this._getFilesContent(data.files);
          }
          break;
      }
    });

    // Auto-send active file when editor changes
    vscode.window.onDidChangeActiveTextEditor(() => this._sendActiveFile());
    setTimeout(() => this._sendActiveFile(), 500);
  }

  sendMessage(message) {
    if (this._view) {
      this._view.show?.(true);
      this._view.webview.postMessage(message);
    }
  }

  _sendActiveFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    this.sendMessage({
      type: 'ACTIVE_FILE',
      filename: vscode.workspace.asRelativePath(editor.document.uri),
      content: editor.document.getText(),
      language: editor.document.languageId
    });
  }

  async _writeFile(filename, code) {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders) {
      vscode.window.showErrorMessage('CodeGenie: Please open a workspace/folder first.');
      return;
    }
    const uri = vscode.Uri.joinPath(folders[0].uri, filename);
    try { await vscode.workspace.fs.stat(uri); } catch { await vscode.workspace.fs.writeFile(uri, Buffer.from('')); }
    const doc = await vscode.workspace.openTextDocument(uri);
    const edit = new vscode.WorkspaceEdit();
    edit.replace(uri, new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length)), code);
    await vscode.workspace.applyEdit(edit);
    await doc.save();
    await vscode.window.showTextDocument(doc);
    vscode.window.showInformationMessage(`✅ CodeGenie applied changes to: ${filename}`);
  }

  async _readWorkspace() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders) return;
    const files = await vscode.workspace.findFiles('**/*', '{**/node_modules/**,**/.git/**,**/dist/**}', 200);
    this.sendMessage({
      type: 'WORKSPACE_FILES',
      value: files.map(f => ({ name: vscode.workspace.asRelativePath(f), path: f.fsPath }))
    });
  }

  async _getFilesContent(fileNames) {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders) return;

    let filesContent = [];
    for (const name of fileNames) {
      try {
        const uri = vscode.Uri.joinPath(folders[0].uri, name);
        const data = await vscode.workspace.fs.readFile(uri);
        const content = Buffer.from(data).toString('utf8');
        filesContent.push({ name, content });
      } catch (err) {
        console.error(`Failed to read file ${name}`, err);
      }
    }
    
    this.sendMessage({
      type: 'FILES_CONTENT',
      files: filesContent
    });
  }

  _getHtmlForWebview(webview) {
    // Serve the standalone HTML file — no build process needed
    const htmlPath = path.join(this._context.extensionPath, 'media', 'main.html');

    if (!fs.existsSync(htmlPath)) {
      return `<!DOCTYPE html><html><body style="color:var(--vscode-sideBar-foreground);padding:20px;font-family:var(--vscode-font-family)">
        <h2>⚠️ Extension Error</h2><p>media/main.html not found in the extension folder.</p>
      </body></html>`;
    }

    const nonce = [...Array(32)].map(() => Math.random().toString(36)[2]).join('');
    const csp = webview.cspSource;

    let html = fs.readFileSync(htmlPath, 'utf8');

    // Inject VS Code API bridge + CSP into <head>
    const injection = `
<meta http-equiv="Content-Security-Policy" content="
  default-src 'none';
  img-src ${csp} data: blob:;
  script-src 'nonce-${nonce}';
  style-src 'unsafe-inline';
  font-src data:;
  connect-src http://localhost:3000 http://localhost:11434 https://generativelanguage.googleapis.com;
">
<script nonce="${nonce}">
  (function() {
    try { window.vscode = acquireVsCodeApi(); } catch(e) {}
  })();
</script>`;

    html = html.replace('<head>', `<head>\n${injection}`);

    // Add nonce to every <script> tag
    html = html.replace(/<script(?!\s[^>]*nonce)/g, `<script nonce="${nonce}"`);

    return html;
  }
}

module.exports = SidebarProvider;
