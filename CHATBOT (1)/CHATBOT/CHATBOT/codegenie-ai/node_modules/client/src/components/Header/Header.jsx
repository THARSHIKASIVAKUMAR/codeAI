import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import { executeCode } from '../../services/api';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const { 
    activeFile, setExecutionResult, isExecuting, setIsExecuting, 
    selectedModel, setSelectedModel, user, logout
  } = useAppContext();
  const [showSettings, setShowSettings] = useState(false);


  const handleRunCode = async () => {
    if (!activeFile) return;
    setIsExecuting(true);
    setExecutionResult(null);
    try {
      const result = await executeCode(activeFile.content, activeFile.type);
      setExecutionResult(result);
    } catch (error) {
      setExecutionResult({ success: false, error: 'Sandbox execution error.' });
    } finally {
      setIsExecuting(false);
    }
  };


  return (
    <>
      <header className="app-header animate-fade">
        <div className="header-left">
          <div className="platform-logo" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
            <i className="fas fa-terminal logo-icon"></i>
            <span>CodeGenie</span>
          </div>
          <nav className="header-nav">
             <button onClick={() => navigate('/dashboard')} className="nav-link-btn">Dashboard</button>
             <button onClick={() => navigate('/workspace')} className="nav-link-btn">Workspace</button>
          </nav>
        </div>

        <div className="header-center">
          <div className="global-search">
            <i className="fas fa-search"></i>
            <input type="text" placeholder="Search or ask anything..." readOnly />
            <span className="search-shortcut">Ctrl K</span>
          </div>
        </div>
        
        <div className="header-right">
          <div className="model-selector-wrapper">
            <select 
              className="model-select-compact"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              <option value="gemini">Gemini Pro</option>
              <option value="qwen2.5-coder">Ollama: Qwen</option>
            </select>
          </div>


          <button 
            className="run-action-btn" 
            onClick={handleRunCode}
            disabled={isExecuting || !activeFile}
          >
            {isExecuting ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-play"></i>}
            <span>Run</span>
          </button>

          <div className="user-profile-mini" onClick={logout} title="Sign Out">
            {user?.username?.[0].toUpperCase() || 'G'}
          </div>
        </div>
      </header>

    </>
  );
};

export default Header;
