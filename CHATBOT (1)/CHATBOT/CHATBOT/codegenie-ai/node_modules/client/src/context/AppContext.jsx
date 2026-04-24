/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { getLanguageMeta } from '../utils/languages';
import { CONFIGURABLE_PROVIDER_IDS } from '../constants/modelConfig';
import {
  listOllamaModels,
  pullOllamaModel as apiPullModel,
  loginUser,
  registerUser,
  createProject as apiCreateProject,
} from '../services/api';

const AppContext = createContext();
const PROVIDER_KEY_STORAGE_PREFIX = 'codegenie_provider_key_';

const loadProviderKeys = () => CONFIGURABLE_PROVIDER_IDS.reduce((acc, providerId) => {
  acc[providerId] = localStorage.getItem(`${PROVIDER_KEY_STORAGE_PREFIX}${providerId}`) || '';
  return acc;
}, {});

const DEFAULT_FILES = [
  { id: '1', name: 'app.js', content: '// CodeGenie AI - Express Server Boilerplate\nconst express = require("express");\nconst app = express();\n\napp.get("/", (req, res) => {\n  res.send("Hello World!");\n});\n\napp.listen(3000, () => console.log("Server running..."));' },
  { id: '2', name: 'server.js', content: '// Main entrypoint for CodeGenie AI backend\nrequire("dotenv").config();\nconsole.log("Starting backend...");\n' },
  { id: '3', name: 'style.css', content: 'body {\n  margin: 0;\n  padding: 0;\n  background: #0b0c0e;\n  color: white;\n}' },
  { id: '4', name: 'index.html', content: '<!DOCTYPE html>\n<html>\n<head>\n  <title>CodeGenie App</title>\n</head>\n<body>\n  <div id="root"><h1>Hello CodeGenie!</h1></div>\n</body>\n</html>' }
].map(f => {
  const meta = getLanguageMeta(f.name);
  return { ...f, type: meta.id, icon: meta.icon, color: meta.color };
});

const DEFAULT_CHAT = [
  { role: 'bot', text: '<b>CodeGenie v3.0</b> initialized. I am ready to transform your code. What are we building today?' }
];

export const AppProvider = ({ children }) => {
  const [files, setFiles] = useState(() => {
    const saved = localStorage.getItem('codegenie_files');
    return saved ? JSON.parse(saved) : DEFAULT_FILES;
  });
  const [activeFileId, setActiveFileId] = useState('1');
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = localStorage.getItem('codegenie_chat');
    return saved ? JSON.parse(saved) : DEFAULT_CHAT;
  });
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('codegenie_model') || 'auto');
  const [temperature, setTemperature] = useState(() => parseFloat(localStorage.getItem('codegenie_temp') || '0.7'));
  const [maxTokens, setMaxTokens] = useState(() => parseInt(localStorage.getItem('codegenie_tokens') || '2048'));
  const [providerKeys, setProviderKeys] = useState(loadProviderKeys);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [modelPullStatus, setModelPullStatus] = useState({}); // { [modelId]: { status, progress } }
  const [activeSideBarTab, setActiveSideBarTab] = useState(() => {
    const saved = localStorage.getItem('codegenie_sidebar');
    return (saved === 'ai') ? 'files' : (saved || 'files');
  });
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState('terminal');

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('codegenie_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('codegenie_token'));
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [previewContent, setPreviewContent] = useState('');

  const activeFile = files.find(f => f.id === activeFileId);

  useEffect(() => {
    localStorage.setItem('codegenie_files', JSON.stringify(files));
    localStorage.setItem('codegenie_chat', JSON.stringify(chatHistory));
    localStorage.setItem('codegenie_model', selectedModel);
    localStorage.setItem('codegenie_temp', String(temperature));
    localStorage.setItem('codegenie_tokens', String(maxTokens));
    localStorage.setItem('codegenie_sidebar', activeSideBarTab);
    CONFIGURABLE_PROVIDER_IDS.forEach((providerId) => {
      const value = providerKeys[providerId] || '';
      const storageKey = `${PROVIDER_KEY_STORAGE_PREFIX}${providerId}`;
      if (value) {
        localStorage.setItem(storageKey, value);
      } else {
        localStorage.removeItem(storageKey);
      }
    });
  }, [files, chatHistory, providerKeys, selectedModel, temperature, maxTokens, activeSideBarTab]);

  // Refresh list of locally-installed Ollama models
  const refreshOllamaModels = useCallback(async () => {
    const data = await listOllamaModels();
    setOllamaModels(data.models || []);
  }, []);

  useEffect(() => {
    refreshOllamaModels();
    const interval = setInterval(refreshOllamaModels, 15000);
    return () => clearInterval(interval);
  }, [refreshOllamaModels]);

  // Pull an Ollama model with streaming progress
  const pullOllamaModel = useCallback(async (modelId) => {
    setModelPullStatus(prev => ({ ...prev, [modelId]: { status: 'pulling', progress: 0, total: 0, digest: '' } }));
    try {
      await apiPullModel(modelId, (data) => {
        setModelPullStatus(prev => ({
          ...prev,
          [modelId]: {
            status: data.status === 'success' ? 'done' : 'pulling',
            progress: data.completed || 0,
            total: data.total || 0,
            digest: data.digest || ''
          }
        }));
      });
      setModelPullStatus(prev => ({ ...prev, [modelId]: { status: 'done', progress: 1, total: 1 } }));
      await refreshOllamaModels();
    } catch (e) {
      setModelPullStatus(prev => ({ ...prev, [modelId]: { status: 'error', error: e.message } }));
    }
  }, [refreshOllamaModels]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('codegenie_token', token);
      localStorage.setItem('codegenie_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('codegenie_token');
      localStorage.removeItem('codegenie_user');
    }
  }, [token, user]);

  // File Operations
  const updateFileContent = (id, content) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, content } : f));
  };

  const createFile = (name) => {
    const meta = getLanguageMeta(name);
    const newFile = {
      id: Date.now().toString(),
      name,
      type: meta.id,
      icon: meta.icon,
      color: meta.color,
      content: ''
    };
    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newFile.id);
  };

  const deleteFile = (id) => {
    setFiles(prev => {
      const filtered = prev.filter(f => f.id !== id);
      if (activeFileId === id) {
        if (filtered.length > 0) {
          setActiveFileId(filtered[0].id);
        } else {
          setActiveFileId(null);
        }
      }
      return filtered;
    });
  };

  const renameFile = (id, newName) => {
    const meta = getLanguageMeta(newName);
    setFiles(prev => prev.map(f => f.id === id ? {
      ...f,
      name: newName,
      type: meta.id,
      icon: meta.icon,
      color: meta.color
    } : f));
  };

  // Chat Operations
  const addChatMessage = (role, text, payload = null) => {
    setChatHistory(prev => [...prev.slice(-20), { role, text, payload }]);
  };

  const clearChat = () => {
    setChatHistory([...DEFAULT_CHAT]);
  };

  // VS Code Bridge
  const vscode = window.vscode;

  useEffect(() => {
    if (vscode) {
      window.addEventListener('message', (event) => {
        const message = event.data;
        switch (message.type) {
          case 'WORKSPACE_FILES':
            // Logic to handle workspace files if needed
            console.log('Received workspace files:', message.value);
            break;
        }
      });
      // Initial workspace scan
      vscode.postMessage({ type: 'READ_WORKSPACE' });
    }
  }, [vscode]);

  // Comparison & AI
  const openComparison = (payload) => {
    const existingFile = files.find(f => f.name === payload.filename);
    setComparisonData({
      active: true,
      original: existingFile ? existingFile.content : '',
      suggested: payload.code,
      filename: payload.filename
    });
  };

  const closeComparison = () => setComparisonData(null);

  const setProviderKey = useCallback((providerId, value) => {
    setProviderKeys(prev => ({ ...prev, [providerId]: value }));
  }, []);

  const applyAiCode = (payload) => {
    if (vscode) {
      // Direct VS Code Workspace Write
      vscode.postMessage({
        type: 'WRITE_FILE',
        filename: payload.filename,
        code: payload.code
      });
      return;
    }

    const existingFile = files.find(f => f.name === payload.filename);
    if (existingFile) {
      updateFileContent(existingFile.id, payload.code);
      setActiveFileId(existingFile.id);
    } else {
      createFile(payload.filename);
      setTimeout(() => {
        setFiles(prev => prev.map(f => f.name === payload.filename ? { ...f, content: payload.code } : f));
      }, 0);
    }
  };

  // Live Preview Sync
  useEffect(() => {
    const htmlFile = files.find(f => f.name === 'index.html');
    const cssFile = files.find(f => f.name === 'style.css');
    const jsFile = files.find(f => f.name === 'app.js');

    if (htmlFile) {
      let content = htmlFile.content || '';
      if (cssFile) content = content.replace('</head>', `<style>${cssFile.content}</style></head>`);
      if (jsFile) content = content.replace('</body>', `<script>${jsFile.content}</script></body>`);
      setPreviewContent(content);
    } else {
      setPreviewContent('<html><body style="background:#0b0c0e; color:#475569; display:flex; justify-content:center; align-items:center; height:100vh;"><div>index.html not found</div></body></html>');
    }
  }, [files]);

  // Auth Operations
  const login = async (email, password) => {
    const data = await loginUser(email, password);
    if (data.status === 'success') {
      setToken(data.token);
      setUser(data.data.user);
    } else throw new Error(data.message);
  };

  const register = async (username, email, password) => {
    const data = await registerUser(username, email, password);
    if (data.status === 'success') {
      setToken(data.token);
      setUser(data.data.user);
    } else throw new Error(data.message);
  };

  const logout = () => { setToken(null); setUser(null); };

  // Project Operations
  const switchProject = (id) => {
    const project = projects.find(p => p._id === id);
    if (project) {
      setFiles(project.files);
      setActiveProjectId(id);
      if (project.files.length > 0) setActiveFileId(project.files[0].id);
    }
  };

  const saveProject = async (name) => {
    if (vscode) {
      vscode.postMessage({ type: 'onInfo', value: `Saving project "${name}" in VS Code mode...` });
      return;
    }
    if (!token) return;
    try {
      const data = await apiCreateProject(name, files, token);
      if (data.status === 'success') {
        setProjects(prev => [...prev, data.data.project]);
        setActiveProjectId(data.data.project._id);
      }
    } catch (e) {
      console.error('[AppContext] saveProject error:', e.message);
    }
  };

  return (
    <AppContext.Provider value={{
      files, setFiles, activeFileId, setActiveFileId, activeFile,
      updateFileContent, createFile, deleteFile, renameFile,
      chatHistory, setChatHistory, addChatMessage, clearChat,
      isAiLoading, setIsAiLoading, executionResult, setExecutionResult,
      isExecuting, setIsExecuting,
      selectedModel, setSelectedModel,
      temperature, setTemperature,
      maxTokens, setMaxTokens,
      providerKeys, setProviderKey,
      ollamaModels, modelPullStatus, pullOllamaModel, refreshOllamaModels,
      activeSideBarTab, setActiveSideBarTab,
      isAiPanelOpen, setIsAiPanelOpen,
      activeBottomTab, setActiveBottomTab, user, token, login, register, logout,
      projects, setProjects, activeProjectId, switchProject, saveProject,
      previewContent, comparisonData, openComparison, closeComparison, applyAiCode,
      isVsCode: !!vscode
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
