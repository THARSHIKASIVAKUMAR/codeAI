import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import './Sidebar.css'; // Reuse sidebar base styles

const SearchSidebar = () => {
  const [query, setQuery] = useState('');
  const { files, setActiveFileId } = useAppContext();

  const results = query.trim() 
    ? files.filter(f => f.name.toLowerCase().includes(query.toLowerCase()) || f.content.toLowerCase().includes(query.toLowerCase()))
    : [];

  return (
    <div className="sidebar animate-slide">
      <div className="sidebar-header">
        <div className="section-title">SEARCH</div>
      </div>
      
      <div className="search-container p-3">
        <div className="search-input-wrapper">
          <input 
            autoFocus
            className="search-input"
            placeholder="Search filenames or content..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="search-options">
            <i className="fas fa-case-sensitive" title="Match Case"></i>
            <i className="fas fa-whole-word" title="Match Whole Word"></i>
            <i className="fas fa-regex" title="Use Regular Expression"></i>
          </div>
        </div>
      </div>

      <div className="explorer-content">
        <div className="explorer-section">
          <div className="section-title">{results.length} RESULTS</div>
          <div className="file-tree">
            {results.map(file => (
              <div 
                key={file.id} 
                className="file-item"
                onClick={() => setActiveFileId(file.id)}
              >
                <div className="file-info">
                  <i className={`fab ${file.icon}`} style={{color: file.color}}></i>
                  <span>{file.name}</span>
                </div>
              </div>
            ))}
            {query && results.length === 0 && (
              <div className="empty-results">No matches found.</div>
            )}
            {!query && (
              <div className="search-hint">Type to search in your workspace...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchSidebar;
