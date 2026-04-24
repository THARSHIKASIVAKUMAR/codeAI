import React, { useState } from 'react';
import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';
import CodeEditor from '../components/CodeEditor';
import Sidebar from '../components/Sidebar/Sidebar';
import SearchSidebar from '../components/Sidebar/SearchSidebar';

import SettingsSidebar from '../components/Sidebar/SettingsSidebar';
import AIPanel from '../components/AIPanel/AIPanel';
import ActivityBar from '../components/ActivityBar';
import Breadcrumbs from '../components/Breadcrumbs';
import StatusBar from '../components/StatusBar';
import ComparisonView from '../components/ComparisonView';
import TerminalPanel from '../components/TerminalPanel';
import PreviewPanel from '../components/PreviewPanel';
import { useAppContext } from '../context/AppContext';
import './Home.css';

const Home = () => {
  const { 
    executionResult, isExecuting, comparisonData, 
    closeComparison, applyAiCode, activeSideBarTab,
    isAiPanelOpen,
    activeBottomTab, setActiveBottomTab, clearChat
  } = useAppContext();

  React.useEffect(() => {
    window.forceClearChat = clearChat;
    window.forceCloseModal = closeComparison;
    window.mode = 'AGENT_MODE_EXECUTION';
  }, [clearChat, closeComparison]);

  return (
    <div className="home-layout">
      <Header />
      
      <div className="main-stage">
        <ActivityBar />
        
        {activeSideBarTab === 'files' && <Sidebar />}
        {activeSideBarTab === 'search' && <SearchSidebar />}

        {activeSideBarTab === 'settings' && <SettingsSidebar />}
        
        {comparisonData?.active && (
          <ComparisonView 
            {...comparisonData} 
            onAccept={() => applyAiCode(comparisonData)}
            onCancel={closeComparison}
          />
        )}
        
        <div className="editor-zone">
          <Breadcrumbs />
          
          <div className="workspace-content">
            <CodeEditor />
            
            <div className="execution-panel">
              <div className="execution-header">
                <div className="panel-tabs">
                  <span 
                    className={`panel-tab ${activeBottomTab === 'terminal' ? 'active' : ''}`}
                    onClick={() => setActiveBottomTab('terminal')}
                  >
                    <i className="fas fa-terminal"></i> Output
                  </span>
                  <span 
                    className={`panel-tab ${activeBottomTab === 'preview' ? 'active' : ''}`}
                    onClick={() => setActiveBottomTab('preview')}
                  >
                    <i className="fas fa-desktop"></i> Preview
                  </span>
                </div>
                {isExecuting && <i className="fas fa-spinner fa-spin loader"></i>}
              </div>
              
              <div className="panel-content">
                {activeBottomTab === 'terminal' ? <TerminalPanel /> : <PreviewPanel />}
              </div>
            </div>
          </div>
        </div>
        {isAiPanelOpen && <AIPanel />}
      </div>

      <StatusBar />
    </div>
  );
};

export default Home;
