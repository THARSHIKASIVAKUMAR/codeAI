import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import AuthModal from './components/Auth/AuthModal';
import { useAppContext } from './context/AppContext';
import './index.css'; 

function App() {
  const { token } = useAppContext();

  return (
    <Router>
      <div className="codegenie-app">
        <Routes>
          <Route path="/" element={token ? <Navigate to="/dashboard" /> : <AuthModal />} />
          <Route path="/dashboard" element={token ? <Dashboard /> : <Navigate to="/" />} />
          <Route path="/workspace" element={token ? <Home /> : <Navigate to="/" />} />
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
