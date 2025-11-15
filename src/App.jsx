// src/App.jsx
import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Interview from './components/Interview';
import Writing from './components/Writing';
import Resume from './components/Resume';
import History from './components/History';

function App() {
  const [showHistory, setShowHistory] = useState(false);
  
  // --- NEW: Theme Toggle Logic ---
  const [isDark, setIsDark] = useState(() => {
    // Check localStorage for a saved theme
    const savedTheme = localStorage.getItem('theme');
    // Default to dark mode if nothing is saved
    return savedTheme ? savedTheme === 'dark' : true;
  });

  useEffect(() => {
    // Apply the theme class to the <body>
    if (isDark) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark(!isDark);
  };
  // --------------------------------

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <h1>🚀 CareerSim AI</h1>
          <p className="header-tagline">Your AI-Powered Career Preparation Platform</p>
        </div>
        
        {/* --- NEW: Header Controls Wrapper --- */}
        <div className="header-controls">
          <button onClick={() => setShowHistory(!showHistory)} className="btn-history">
            {showHistory ? '← Back to App' : '📊 Show Interview History'}
          </button>
          
          {/* --- NEW: Theme Toggle Button --- */}
          <button onClick={toggleTheme} className="theme-toggle" title="Toggle Theme">
            {isDark ? '☀️' : '🌙'}
          </button>
        </div>
        {/* ------------------------------------- */}
      </header>

      {showHistory ? (
        <History />
      ) : (
        <main>
          <Resume />
          <div className="features-grid">
            <Interview />
            <Writing />
          </div>
          <Dashboard />
        </main>
      )}
    </>
  );
}

export default App;