import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import './Sidebar.css';

const Sidebar = () => {
  const { 
    files, activeFileId, setActiveFileId, createFile, deleteFile, renameFile,
    user, projects, saveProject, switchProject, activeProjectId
  } = useAppContext();
  
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [editingFileId, setEditingFileId] = useState(null);
  const [editingFileName, setEditingFileName] = useState('');
  const [deletingFileId, setDeletingFileId] = useState(null);
  const [showProjectSwitcher, setShowProjectSwitcher] = useState(false);

  const activeProject = projects.find(p => p._id === activeProjectId);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (newFileName.trim()) {
      createFile(newFileName.trim());
    }
    setNewFileName('');
    setIsCreating(false);
  };

  const handleRenameSubmit = (e, id) => {
    e.preventDefault();
    if (editingFileName.trim()) {
      renameFile(id, editingFileName.trim());
    }
    setEditingFileId(null);
  };

  return (
    <div className="sidebar animate-slide">
      <div className="sidebar-header">
        <div className="project-info" onClick={() => setShowProjectSwitcher(!showProjectSwitcher)}>
          <i className="fas fa-folder-open"></i>
          <span>{activeProject ? activeProject.name : 'Local Workspace'}</span>
          <i className={`fas fa-chevron-${showProjectSwitcher ? 'up' : 'down'} dropdown-icon`}></i>
        </div>
        <button className="new-file-btn" onClick={() => setIsCreating(true)} title="New File">
          <i className="fas fa-plus"></i>
        </button>
      </div>

      {showProjectSwitcher && (
        <div className="project-switcher animate-fade-in">
          <div className="switcher-header">Switch Project</div>
          <div className="project-list">
            {projects.map(p => (
              <div 
                key={p._id} 
                className={`project-item ${activeProjectId === p._id ? 'active' : ''}`}
                onClick={() => { switchProject(p._id); setShowProjectSwitcher(false); }}
              >
                <i className="fas fa-project-diagram"></i> {p.name}
              </div>
            ))}
            {projects.length === 0 && <div className="no-projects">No remote projects</div>}
          </div>
          <button className="save-cloud-btn" onClick={() => {
            const name = prompt('Project Name:');
            if (name) saveProject(name);
          }}>
            <i className="fas fa-cloud-upload-alt"></i> Save to Cloud
          </button>
        </div>
      )}

      <div className="explorer-content">
        <div className="explorer-section">
          <div className="section-title">FILES</div>
          <div className="file-tree">
            {isCreating && (
              <form onSubmit={handleCreateSubmit} className="inline-input-form animate-fade-in">
                <i className="fas fa-file-code"></i>
                <input 
                  autoFocus 
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  onBlur={() => setIsCreating(false)}
                  placeholder="filename.js"
                />
              </form>
            )}

            {files.map(file => (
              <div key={file.id} className="file-item-container">
                {editingFileId === file.id ? (
                  <form onSubmit={(e) => handleRenameSubmit(e, file.id)} className="inline-input-form">
                    <i className={file.icon} style={{color: file.color}}></i>
                    <input 
                      autoFocus 
                      value={editingFileName}
                      onChange={(e) => setEditingFileName(e.target.value)}
                      onBlur={() => setEditingFileId(null)}
                    />
                  </form>
                ) : (
                  <div 
                    className={`file-item ${activeFileId === file.id ? 'active' : ''}`}
                    onClick={() => setActiveFileId(file.id)}
                    draggable="true"
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-codegenie-file', JSON.stringify({
                        id: file.id,
                        name: file.name
                      }));
                      e.dataTransfer.effectAllowed = 'copy';
                      // Optional: add a custom drag image or styling here if desired
                    }}
                  >
                    <div className="file-info">
                      <i className={file.icon} style={{color: file.color}}></i>
                      <span>{file.name}</span>
                    </div>
                    {deletingFileId === file.id ? (
                      <div className="delete-confirm-inline animate-fade-in">
                        <button className="confirm-btn" onClick={(e) => { 
                          e.stopPropagation(); 
                          deleteFile(file.id); 
                          setDeletingFileId(null); 
                        }}>Delete</button>
                        <button className="cancel-btn" onClick={(e) => { 
                          e.stopPropagation(); 
                          setDeletingFileId(null); 
                        }}>Cancel</button>
                      </div>
                    ) : (
                      <div className="file-actions">
                        <button className="file-action-icon" onClick={() => {
                          setEditingFileId(file.id);
                          setEditingFileName(file.name);
                        }} title="Rename">
                          <i className="fas fa-edit"></i>
                        </button>
                        <button id={`delete-btn-${file.id}`} className="file-action-icon delete-hover" onClick={() => {
                          setDeletingFileId(file.id);
                        }} title="Delete">
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {user && (
        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="user-avatar">{user.username.charAt(0).toUpperCase()}</div>
            <div className="user-details">
              <span className="username">{user.username}</span>
              <span className="user-role">Developer</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
