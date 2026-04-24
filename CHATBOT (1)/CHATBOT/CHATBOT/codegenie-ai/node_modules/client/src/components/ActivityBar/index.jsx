import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';
import './ActivityBar.css';

const ActivityBar = () => {
  const navigate = useNavigate();
  const { activeSideBarTab, setActiveSideBarTab, isAiPanelOpen, setIsAiPanelOpen } = useAppContext();

  const handleItemClick = (id, link) => {
    if (id === 'dashboard') {
      navigate('/dashboard');
      return;
    }
    if (id === 'ai') {
      setIsAiPanelOpen(!isAiPanelOpen);
    } else {
      setActiveSideBarTab(id === activeSideBarTab ? '' : id); // Toggle left sidebar off if already active
    }
  };

  const items = [
    { id: 'dashboard', icon: 'fas fa-th-large', label: 'Dashboard', link: '/dashboard' },
    { id: 'files', icon: 'far fa-file', label: 'Explorer' },
    { id: 'search', icon: 'fas fa-search', label: 'Search' },
    { id: 'ai', icon: 'fas fa-robot', label: 'CodeGenie AI' },
  ];

  return (
    <div className="activity-bar">
      <div className="top-items">
        {items.map(item => {
          const isActive = item.id === 'ai' ? isAiPanelOpen : activeSideBarTab === item.id;
          return (
          <div 
            key={item.id}
            className={`activity-item ${isActive ? 'active' : ''}`}
            onClick={() => handleItemClick(item.id, item.link)}
            title={item.label}
          >
            <i className={item.icon}></i>
          </div>
        )})}
      </div>
      <div className="bottom-items">
        <div className="activity-item" title="Accounts">
          <i className="far fa-user-circle"></i>
        </div>
        <div 
          className={`activity-item ${activeSideBarTab === 'settings' ? 'active' : ''}`} 
          title="Settings"
          onClick={() => setActiveSideBarTab('settings')}
        >
          <i className="fas fa-cog"></i>
        </div>
      </div>
    </div>
  );
};

export default ActivityBar;
