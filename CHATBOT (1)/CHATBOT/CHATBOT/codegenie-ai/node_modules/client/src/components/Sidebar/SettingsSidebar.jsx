import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { AVAILABLE_MODELS, CONFIGURABLE_PROVIDER_IDS, PROVIDER_CONFIG } from '../../constants/modelConfig';
import './Sidebar.css';

const SettingsSidebar = () => {
  const {
    selectedModel, setSelectedModel,
    temperature, setTemperature,
    maxTokens, setMaxTokens,
    providerKeys, setProviderKey,
    ollamaModels,
    clearChat
  } = useAppContext();

  const labelStyle = {
    display: 'block',
    fontSize: '0.7rem',
    color: 'var(--text-mute)',
    marginBottom: '8px',
    fontWeight: '600'
  };

  const inputStyle = {
    width: '100%',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-light)',
    color: 'var(--text-main)',
    padding: '6px 10px',
    borderRadius: '4px',
    fontSize: '0.8rem',
    outline: 'none'
  };

  const sectionStyle = { marginBottom: '20px' };

  return (
    <div className="sidebar animate-slide">
      <div className="sidebar-header">
        <div className="section-title">SETTINGS</div>
      </div>

      <div className="explorer-content">
        <div className="explorer-section">
          <div className="section-title">AI CONFIGURATION</div>
          <div style={{ padding: '0 20px 20px' }}>


            {/* Model Select */}
            <div style={sectionStyle}>
              <label style={labelStyle}>DEFAULT AI MODEL</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                style={inputStyle}
              >
                <optgroup label="✨ Smart">
                  {AVAILABLE_MODELS.filter(m => m.type === 'auto').map(model => (
                    <option key={model.id} value={model.id}>{model.label}</option>
                  ))}
                </optgroup>
                <optgroup label="☁️ Cloud Models">
                  {AVAILABLE_MODELS.filter(m => m.type === 'cloud').map(model => (
                    <option key={model.id} value={model.id}>{model.label}</option>
                  ))}
                </optgroup>
                <optgroup label="🖥️ Local Models (Ollama)">
                  {AVAILABLE_MODELS.filter(m => m.type === 'local').map(model => {
                    const isInstalled = ollamaModels.some(om => om.name?.startsWith(model.id));
                    return (
                      <option key={model.id} value={model.id}>
                        {model.label}{isInstalled ? ' ✓' : ''}
                      </option>
                    );
                  })}
                </optgroup>
              </select>
            </div>

            {CONFIGURABLE_PROVIDER_IDS.map((providerId) => (
              <div style={sectionStyle} key={providerId}>
                <label style={labelStyle}>{PROVIDER_CONFIG[providerId].label.toUpperCase()} API KEY (Optional Override)</label>
                <input
                  type="password"
                  value={providerKeys[providerId] || ''}
                  onChange={(e) => setProviderKey(providerId, e.target.value)}
                  style={inputStyle}
                  placeholder={`Enter ${PROVIDER_CONFIG[providerId].label} API key`}
                />
              </div>
            ))}



            {/* Temperature */}
            <div style={sectionStyle}>
              <label style={labelStyle}>
                TEMPERATURE —{' '}
                <span style={{ color: 'var(--accent)' }}>{temperature.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.05"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                fontSize: '0.6rem', color: 'var(--text-dim)', marginTop: '4px'
              }}>
                <span>Precise (0)</span>
                <span>Creative (2)</span>
              </div>
            </div>

            {/* Max Tokens */}
            <div style={sectionStyle}>
              <label style={labelStyle}>
                MAX TOKENS —{' '}
                <span style={{ color: 'var(--accent)' }}>{maxTokens.toLocaleString()}</span>
              </label>
              <input
                type="range"
                min="256"
                max="8192"
                step="256"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                fontSize: '0.6rem', color: 'var(--text-dim)', marginTop: '4px'
              }}>
                <span>256</span>
                <span>8,192</span>
              </div>
            </div>

            {/* Maintenance */}
            <div style={sectionStyle}>
              <label style={labelStyle}>MAINTENANCE</label>
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to clear all chat history?')) {
                    clearChat();
                  }
                }}
                style={{
                  width: '100%',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  color: '#ef4444',
                  padding: '8px',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <i className="fas fa-trash-alt" style={{ marginRight: '8px' }}></i>
                Clear Chat History
              </button>
            </div>
          </div>
        </div>

        {/* Ollama Status Section */}
        <div className="explorer-section">
          <div className="section-title">LOCAL MODELS (OLLAMA)</div>
          <div style={{ padding: '0 20px 16px', fontSize: '0.75rem', color: 'var(--text-mute)' }}>
            {ollamaModels.length === 0 ? (
              <p style={{ color: 'var(--text-dim)', fontStyle: 'italic', lineHeight: 1.6 }}>
                No local models installed. Open the model picker and click{' '}
                <strong style={{ color: 'var(--accent)' }}>⬇ Download</strong> to pull one.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ollamaModels.map((m, i) => (
                  <li key={i} style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    background: 'var(--bg-elevated)', borderRadius: '6px',
                    padding: '5px 10px'
                  }}>
                    <i className="fas fa-circle-check" style={{ color: '#10b981', fontSize: '0.7rem' }}></i>
                    <span style={{ color: 'var(--text-sec)', fontFamily: 'Fira Code, monospace', fontSize: '0.72rem' }}>
                      {m.name}
                    </span>
                    {m.size && (
                      <span style={{ marginLeft: 'auto', color: 'var(--text-dim)', fontSize: '0.65rem' }}>
                        {(m.size / 1e9).toFixed(1)} GB
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p style={{ marginTop: '10px', fontSize: '0.65rem', color: 'var(--text-dim)' }}>
              Ensure{' '}
              <code style={{ color: 'var(--accent)', fontFamily: 'Fira Code, monospace' }}>ollama serve</code>
              {' '}is running to enable local inference.
            </p>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="explorer-section">
          <div className="section-title">KEYBOARD SHORTCUTS</div>
          <div style={{ padding: '0 20px 16px' }}>
            {[
              ['Ctrl + L', 'Focus AI Chat'],
              ['Ctrl + Enter', 'Run Code'],
              ['Shift + Enter', 'New Line in Chat'],
              ['Esc', 'Close Picker / Modal'],
            ].map(([key, action]) => (
              <div key={key} style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginBottom: '8px', fontSize: '0.72rem'
              }}>
                <code style={{
                  background: 'var(--bg-elevated)', padding: '2px 7px',
                  borderRadius: '4px', color: 'var(--accent)',
                  fontFamily: 'Fira Code, monospace', border: '1px solid var(--border-light)'
                }}>{key}</code>
                <span style={{ color: 'var(--text-mute)' }}>{action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* About */}
        <div className="explorer-section">
          <div className="section-title">ABOUT</div>
          <div style={{ padding: '0 20px 20px', fontSize: '0.75rem', color: 'var(--text-mute)', lineHeight: 1.7 }}>
            <p style={{ marginBottom: '4px' }}>
              <strong style={{ color: 'var(--text-sec)' }}>CodeGenie AI</strong> v3.0.0
            </p>
            <p>{AVAILABLE_MODELS.length} AI models · Local + Cloud</p>
            <p>Built with ❤️ by Antigravity</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsSidebar;
