// src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function Dashboard() {
  const [scores, setScores] = useState([]);
  // --- NEW: Add fillerWords to averages state ---
  const [averages, setAverages] = useState({ clarity: 0, coherence: 0, fillerWords: 0 });
  // ---------------------------------------------

  // --- UPDATED: loadData function ---
  const loadData = () => {
    const allScores = JSON.parse(localStorage.getItem('interviewScores')) || [];
    setScores(allScores);

    if (allScores.length > 0) {
      const totalClarity = allScores.reduce((sum, s) => sum + s.clarity, 0);
      const totalCoherence = allScores.reduce((sum, s) => sum + s.coherence, 0);
      // 1. Calculate total filler words
      const totalFillerWords = allScores.reduce((sum, s) => sum + (s.fillerWords || 0), 0);
      
      setAverages({
        clarity: (totalClarity / allScores.length).toFixed(1),
        coherence: (totalCoherence / allScores.length).toFixed(1),
        // 2. Set average filler words
        fillerWords: (totalFillerWords / allScores.length).toFixed(1),
      });
    } else {
      setAverages({ clarity: 0, coherence: 0, fillerWords: 0 });
    }
  };
  // ----------------------------------

  useEffect(() => {
    loadData();
    window.addEventListener('interviewEnded', loadData);
    window.addEventListener('historyCleared', loadData);
    return () => {
      window.removeEventListener('interviewEnded', loadData);
      window.removeEventListener('historyCleared', loadData);
    };
  }, []);

  const handleClearHistory = () => {
    localStorage.removeItem('interviewScores');
    localStorage.removeItem('interviewChats');
    window.dispatchEvent(new CustomEvent('historyCleared'));
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>Your Feedback Dashboard</h2>
        <button onClick={handleClearHistory} className="btn-clear">
          Clear All History
        </button>
      </div>
      
      <div className="chart-container">
        <h3>Progress Over Time</h3>
        <p>Your average Clarity is: <strong>{averages.clarity}</strong> / 10</p>
        <p>Your average Coherence is: <strong>{averages.coherence}</strong> / 10</p>
        {/* --- NEW: Display average filler words --- */}
        <p className="filler-word-stat">
          Your average filler words per answer: <strong>{averages.fillerWords}</strong>
        </p>
        {/* ----------------------------------------- */}
        
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={scores} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#555" />
            <XAxis dataKey="date" hide />
            <YAxis domain={[0, 10]} stroke="#eee" />
            <Tooltip 
              contentStyle={{ backgroundColor: '#242424' }} 
              labelFormatter={(label) => new Date(label).toLocaleDateString()}
            />
            <Legend />
            <Line type="monotone" dataKey="clarity" stroke="#8884d8" />
            <Line type="monotone" dataKey="coherence" stroke="#82ca9d" />
            {/* --- NEW: Add Filler Words line to chart --- */}
            <Line type="monotone" dataKey="fillerWords" name="Filler Words" stroke="#ffc658" />
            {/* --------------------------------------------- */}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="suggestions-container">
        <h3>Adaptive Learning Suggestions</h3>
        
        {scores.length === 0 && (
          <p>Complete an interview to see your personalized suggestions!</p>
        )}
        
        {averages.clarity < 6 && scores.length > 0 && (
          <div className="suggestion-card">
            <strong>Next Step: Practice Clarity</strong>
            <p>Your answers are a bit unclear. Try using the STAR method (Situation, Task, Action, Result) to structure your next answer.</p>
          </div>
        )}
        
        {averages.coherence < 6 && scores.length > 0 && (
          <div className="suggestion-card">
            <strong>Next Step: Practice Coherence</strong>
            <p>Your thoughts seem to wander. Before answering, take a deep breath and think of 2-3 key points you want to make.</p>
          </div>
        )}

        {/* --- NEW: Adaptive Suggestion for Filler Words --- */}
        {averages.fillerWords > 2 && scores.length > 0 && (
          <div className="suggestion-card">
            <strong>Next Step: Practice Concision</strong>
            <p>We've noticed you use {averages.fillerWords} filler words per answer. Try to pause and think instead of using 'um' or 'like'.</p>
          </div>
        )}
        {/* ------------------------------------------------- */}
        
        {averages.clarity >= 6 && averages.coherence >= 6 && averages.fillerWords <= 2 && scores.length > 0 && (
          <div className="suggestion-card">
            <strong>Great work!</strong>
            <p>Your scores are strong and your communication is concise. Try a new challenge: Ask the AI to give you a "stress interview" question.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;