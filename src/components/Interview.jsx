// src/components/Interview.jsx
import React, { useState, useEffect } from 'react';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();

recognition.continuous = true;
recognition.interimResults = true;
recognition.lang = 'en-US';

const baseSystemPrompt = `You are an expert hiring manager. You will conduct a mock behavioral interview. Start with a simple greeting and the first question. After I answer, evaluate my answer briefly (1-2 sentences) and then ask the next logical follow-up question. Keep the interview going.`;

function Interview() {
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState([
    { role: 'system', content: baseSystemPrompt },
  ]);
  const [hasInterviewStarted, setHasInterviewStarted] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [jobRole, setJobRole] = useState('');
  
  // --- NEW: State for Text-to-Speech ---
  const [isVoiceOn, setIsVoiceOn] = useState(true);
  // -------------------------------------

  // --- NEW: Text-to-Speech (TTS) Function ---
  const speak = (text) => {
    // Stop any speaking in progress
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    // You can optionally add more config here (e.g., select a voice)
    // const voices = window.speechSynthesis.getVoices();
    // utterance.voice = voices[0]; 
    window.speechSynthesis.speak(utterance);
  };
  // ----------------------------------------

  useEffect(() => {
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setCurrentTranscript(transcript);
    };

    recognition.onend = () => {
      console.log('Speech recognition ended.');
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
    };
  }, []);

  const handleStartListening = () => {
    setCurrentTranscript('');
    setIsListening(true);
    recognition.start();
    console.log('Mic on');
  };

  const handleStopListening = () => {
    setIsListening(false);
    recognition.stop();
    console.log('Mic off');
  };

  const handleStartInterview = async () => {
    setIsLoading(true);
    setHasInterviewStarted(true);

    const roleSpecificSystemMessage = {
      role: 'system',
      content: `You are an expert hiring manager for a **${jobRole}** position. You will conduct a mock interview. Ask me questions **relevant to this specific role**. Start with a simple greeting and the first question. After I answer, evaluate my answer briefly (1-2 sentences) and then ask the next logical follow-up question. Keep the interview going.`,
    };

    const initialConversation = [roleSpecificSystemMessage];
    setConversation(initialConversation);
    
    try {
      const reply = await groq.chat.completions.create({
        messages: initialConversation,
        model: 'llama-3.1-8b-instant',
      });
      
      const firstQuestion = reply.choices[0].message;
      setConversation((prev) => [...prev, firstQuestion]);
      
      // --- NEW: Speak the first question ---
      if (isVoiceOn) {
        speak(firstQuestion.content);
      }
      // -----------------------------------
      
    } catch (error) {
      console.error('Error starting interview:', error);
    }
    setIsLoading(false);
  };

  const handleEndInterview = () => {
    if (isListening) {
      handleStopListening();
    }
    // --- NEW: Stop any speaking ---
    window.speechSynthesis.cancel();
    // ----------------------------
    
    setIsLoading(false);
    setHasInterviewStarted(false);
    setCurrentTranscript('');
    console.log('Interview ended by user.');
    
    if (conversation.length > 1) { 
      const allChats = JSON.parse(localStorage.getItem('interviewChats')) || [];
      allChats.push(conversation);
      localStorage.setItem('interviewChats', JSON.stringify(allChats));
    }
    
    window.dispatchEvent(new CustomEvent('interviewEnded'));
  };

  const handleSendAnswer = async () => {
    if (isListening) {
      handleStopListening();
    }
    if (!currentTranscript) return;

    setIsLoading(true);

    const userMessage = { role: 'user', content: currentTranscript };
    const newConversation = [...conversation, userMessage];
    setConversation(newConversation);

    const saveScoreToLocalStorage = (scores) => {
      const allScores = JSON.parse(localStorage.getItem('interviewScores')) || [];
      allScores.push({ ...scores, date: new Date().toISOString() });
      localStorage.setItem('interviewScores', JSON.stringify(allScores));
      window.dispatchEvent(new CustomEvent('interviewEnded'));
    };

    const systemPrompt = `You are an interview evaluator. The user's answer is: "${currentTranscript}".
      Listen for filler words like 'um', 'ah', 'like', 'you know'.
      
      Evaluate the answer and return ONLY a JSON object in this exact format:
      {
        "clarity": [a score from 1-10],
        "coherence": [a score from 1-10],
        "filler_word_count": [a number representing the count of filler words],
        "feedback": "[Your 1-2 sentence constructive feedback for the user]",
        "next_question": "[Your next logical follow-up question]"
      }`;

    try {
      const reply = await groq.chat.completions.create({
        messages: [
          ...newConversation,
          { role: 'system', content: systemPrompt },
        ],
        model: 'llama-3.1-8b-instant',
      });

      const responseText = reply.choices[0].message.content;

      try {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('No JSON object found in response.');
        
        const responseJson = JSON.parse(jsonMatch[0]);

        const aiMessage = {
          role: 'assistant',
          content: `${responseJson.feedback}\n\n${responseJson.next_question}`,
        };
        
        setConversation((prev) => [...prev, aiMessage]);

        // --- NEW: Speak the AI's response ---
        if (isVoiceOn) {
          speak(aiMessage.content);
        }
        // ------------------------------------

        saveScoreToLocalStorage({
          clarity: responseJson.clarity,
          coherence: responseJson.coherence,
          fillerWords: responseJson.filler_word_count,
        });

      } catch (parseError) {
        console.error('Error parsing AI response:', parseError, responseText);
        const aiMessage = { role: 'assistant', content: responseText };
        setConversation((prev) => [...prev, aiMessage]);
        
        // --- NEW: Speak the fallback response ---
        if (isVoiceOn) {
          speak(aiMessage.content);
        }
        // --------------------------------------
      }
    } catch (error) {
      console.error('Error sending answer:', error);
    }

    setCurrentTranscript('');
    setIsLoading(false);
  };

  return (
    <div className="interview-container">
      {/* --- NEW: Header with Voice Toggle --- */}
      <div className="interview-header">
        <h2>Mock Interview Simulator</h2>
        <button 
          onClick={() => setIsVoiceOn(!isVoiceOn)}
          className={`btn-voice ${isVoiceOn ? 'on' : 'off'}`}
          title={isVoiceOn ? 'Turn Voice Off' : 'Turn Voice On'}
        >
          {isVoiceOn ? '🔊 Voice ON' : '🔇 Voice OFF'}
        </button>
      </div>
      {/* ------------------------------------- */}

      {hasInterviewStarted && (
        <div className="conversation-history">
          {conversation.map((message, index) =>
            message.role !== 'system' ? (
              <div key={index} className={`message ${message.role}`}>
                <strong>{message.role === 'assistant' ? 'Interviewer' : 'You'}:</strong>
                <p style={{ whiteSpace: 'pre-wrap' }}>{message.content}</p>
              </div>
            ) : null
          )}
          {isLoading && <p className="message assistant">Thinking...</p>}
        </div>
      )}


      {!hasInterviewStarted ? (
        <div className="start-interview-block">
          <label htmlFor="jobRole" style={{ width: '100%' }}>
            Enter Your Target Job Role:
          </label>
          <input
            type="text"
            id="jobRole"
            className="text-input"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
            placeholder="e.g., Software Engineer, Data Scientist..."
          />
          <button 
            onClick={handleStartInterview} 
            disabled={isLoading || !jobRole}
          >
            Start Interview
          </button>
        </div>
      ) : (
        <div className="answer-area">
          <textarea
            value={currentTranscript}
            onChange={(e) => setCurrentTranscript(e.target.value)}
            placeholder="Speak or type your answer here..."
          />
          <div className="buttons">
            <button
              onClick={isListening ? handleStopListening : handleStartListening}
            >
              {isListening ? 'Stop Recording' : 'Record Answer'}
            </button>
            <button
              onClick={handleSendAnswer}
              disabled={isLoading || !currentTranscript}
            >
              Send Answer
            </button>
            <button
              onClick={handleEndInterview}
              className="btn-end"
              disabled={isLoading}
            >
              End Interview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Interview;