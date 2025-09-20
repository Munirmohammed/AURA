import React, { useState, useEffect, useRef, useCallback } from 'react';
import AudioFeedback from '../utils/audioFeedback.js';
import { sendToLocalAI } from '../api/localAura.js';
import './VoiceChatApp.css';

const VoiceChatApp = () => {
  // Core state management
  const [messages, setMessages] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [settings, setSettings] = useState({
    voiceSpeed: 1,
    voicePitch: 1,
    darkMode: true,
    autoSpeak: true
  });
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Refs for speech APIs and controls
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Initialize component and load settings
  useEffect(() => {
    initializeApp();
    loadSettings();
    
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (synthRef.current) window.speechSynthesis.cancel();
      if (abortControllerRef.current) abortControllerRef.current.abort();
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadSettings = () => {
    try {
      const saved = localStorage.getItem('aura-settings');
      if (saved) setSettings(prev => ({ ...prev, ...JSON.parse(saved) }));
      
      const savedMessages = localStorage.getItem('aura-messages');
      if (savedMessages) setMessages(JSON.parse(savedMessages));
      
      const darkMode = localStorage.getItem('aura-dark-mode');
      if (darkMode !== null) {
        setSettings(prev => ({ ...prev, darkMode: JSON.parse(darkMode) }));
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setSettings(prev => ({ ...prev, darkMode: prefersDark }));
      }
    } catch (err) {
      console.warn('Failed to load settings:', err);
    }
  };

  const saveSettings = useCallback((newSettings) => {
    try {
      localStorage.setItem('aura-settings', JSON.stringify(newSettings));
      localStorage.setItem('aura-dark-mode', JSON.stringify(newSettings.darkMode));
    } catch (err) {
      console.warn('Failed to save settings:', err);
    }
  }, []);

  const saveMessages = useCallback((newMessages) => {
    try {
      localStorage.setItem('aura-messages', JSON.stringify(newMessages));
    } catch (err) {
      console.warn('Failed to save messages:', err);
    }
  }, []);

  const initializeApp = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const speechSynthesis = window.speechSynthesis;
    
    if (SpeechRecognition && speechSynthesis) {
      setIsSupported(true);
      setupSpeechRecognition(SpeechRecognition);
      setupSpeechSynthesis();
    } else {
      setIsSupported(false);
      setError('Speech features not supported in this browser. Please use Chrome, Edge, or Safari.');
    }

    const isFirstVisit = !localStorage.getItem('aura-visited');
    if (isFirstVisit) {
      const welcomeMessage = {
        id: Date.now(),
        type: 'ai',
        content: "Hi, I'm AURA. I can hear you, understand you, and talk back — all in real time. What's on your mind?",
        timestamp: new Date().toISOString()
      };
      setMessages([welcomeMessage]);
      localStorage.setItem('aura-visited', 'true');
      setTimeout(() => speakText(welcomeMessage.content), 1000);
    }
  };

  const setupSpeechRecognition = (SpeechRecognition) => {
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setCurrentTranscript('');
      setError(null);
      AudioFeedback.startRecording();
    };

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      setCurrentTranscript(finalTranscript + interimTranscript);
      if (finalTranscript) handleUserInput(finalTranscript.trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setCurrentTranscript('');
      
      if (event.error === 'not-allowed') {
        setPermissionGranted(false);
        setError('Microphone access denied. Please enable microphone permissions.');
      } else if (event.error === 'no-speech') {
        setError("I didn't hear anything. Try speaking closer to your microphone.");
      } else {
        setError("I had trouble hearing you. Please try again.");
      }
      AudioFeedback.error();
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
  };

  const setupSpeechSynthesis = () => {
    synthRef.current = window.speechSynthesis;
  };

  const requestMicrophonePermission = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionGranted(true);
      setError(null);
    } catch (err) {
      setPermissionGranted(false);
      setError('Microphone access is required for voice chat. Please allow microphone access and try again.');
    }
  };

  const handleUserInput = async (text) => {
    if (!text.trim()) return;

    if (synthRef.current) synthRef.current.cancel();
    if (abortControllerRef.current) abortControllerRef.current.abort();

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    saveMessages(updatedMessages);
    setCurrentTranscript('');
    setIsProcessing(true);

    await sendToAI(updatedMessages);
  };

  const sendToAI = async (currentMessages) => {
    try {
      if (!isOnline) {
        throw new Error("I'm here — but I need internet to think deeply. Try again when online?");
      }

      abortControllerRef.current = new AbortController();

      const messagesToSend = currentMessages
        .slice(-6)
        .map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        }));

      let data;
      
      // Check if we're in development mode and API endpoint is not available
      const isDevelopment = import.meta.env.DEV;
      
      if (isDevelopment) {
        try {
          // Try Vercel API first
          const response = await fetch('/api/aura', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: messagesToSend }),
            signal: abortControllerRef.current.signal
          });
          
          if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
            throw new Error('Vercel API not available - using direct API');
          }
          
          const responseText = await response.text();
          if (!responseText.trim()) {
            throw new Error('Empty response - using direct API');
          }
          
          data = JSON.parse(responseText);
        } catch (apiError) {
          // Fallback to direct Groq API call in development
          console.log('Vercel API failed, using direct Groq API:', apiError.message);
          data = await sendToLocalAI(messagesToSend);
        }
      } else {
        // Production - use Vercel API
        const response = await fetch('/api/aura', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: messagesToSend }),
          signal: abortControllerRef.current.signal
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to get response from AURA');
        }

        data = await response.json();
      }
      
      const aiMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: data.reply,
        timestamp: new Date().toISOString()
      };

      const finalMessages = [...currentMessages, aiMessage];
      setMessages(finalMessages);
      saveMessages(finalMessages);

      if (settings.autoSpeak) {
        AudioFeedback.responseReady();
        setTimeout(() => speakText(data.reply), 200);
      }

    } catch (err) {
      if (err.name === 'AbortError') return;

      const errorMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: err.message || "I encountered an issue processing your request. Please try again.",
        timestamp: new Date().toISOString(),
        isError: true
      };

      const finalMessages = [...currentMessages, errorMessage];
      setMessages(finalMessages);
      saveMessages(finalMessages);
      AudioFeedback.error();
    } finally {
      setIsProcessing(false);
    }
  };

  const speakText = (text) => {
    if (!synthRef.current || !text) return;

    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.voiceSpeed;
    utterance.pitch = settings.voicePitch;
    utterance.volume = 0.8;

    const voices = synthRef.current.getVoices();
    const preferredVoice = voices.find(voice => 
      voice.lang.startsWith('en') && (voice.name.includes('Google') || voice.name.includes('Microsoft'))
    ) || voices.find(voice => voice.lang.startsWith('en'));
    
    if (preferredVoice) utterance.voice = preferredVoice;
    synthRef.current.speak(utterance);
  };

  const toggleListening = () => {
    if (!isSupported) {
      setError('Speech recognition not supported in this browser.');
      return;
    }

    if (!permissionGranted) {
      requestMicrophonePermission();
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if (isProcessing) {
        if (abortControllerRef.current) abortControllerRef.current.abort();
        setIsProcessing(false);
      }
      if (synthRef.current) synthRef.current.cancel();
      setError(null);
      recognitionRef.current?.start();
    }
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem('aura-messages');
  };

  const exportTranscript = () => {
    const transcript = messages
      .map(msg => `[${new Date(msg.timestamp).toLocaleString()}] ${msg.type.toUpperCase()}: ${msg.content}`)
      .join('\n\n');
    
    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura-conversation-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const updateSettings = (newSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  return (
    <div className={`voice-chat-app ${settings.darkMode ? 'dark' : 'light'}`}>
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="logo">🌟</span>
            AURA
            <span className="subtitle">Voice AI Assistant</span>
          </h1>
          <div className="header-controls">
            <div className="status-indicators">
              {!isOnline && <span className="status offline">Offline</span>}
              {isProcessing && <span className="status processing">Thinking...</span>}
            </div>
            <button
              className="settings-button"
              onClick={() => setShowSettings(!showSettings)}
              title="Settings"
            >
              ⚙️
            </button>
          </div>
        </div>
      </header>

      {/* Error Display */}
      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="settings-panel">
          <h3>Settings</h3>
          
          <div className="setting-group">
            <label>Voice Speed: {settings.voiceSpeed}x</label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={settings.voiceSpeed}
              onChange={(e) => updateSettings({...settings, voiceSpeed: parseFloat(e.target.value)})}
            />
          </div>

          <div className="setting-group">
            <label>Voice Pitch: {settings.voicePitch}</label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={settings.voicePitch}
              onChange={(e) => updateSettings({...settings, voicePitch: parseFloat(e.target.value)})}
            />
          </div>

          <div className="setting-group">
            <label>
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={(e) => updateSettings({...settings, autoSpeak: e.target.checked})}
              />
              Auto-speak responses
            </label>
          </div>

          <div className="setting-group">
            <label>
              <input
                type="checkbox"
                checked={settings.darkMode}
                onChange={(e) => updateSettings({...settings, darkMode: e.target.checked})}
              />
              Dark mode
            </label>
          </div>

          <div className="setting-actions">
            <button onClick={clearChat} className="clear-button">
              Clear Chat
            </button>
            <button onClick={exportTranscript} className="export-button">
              Export Transcript
            </button>
          </div>
        </div>
      )}

      {/* Messages Container */}
      <main className="messages-container">
        <div className="messages-list">
          {messages.map(message => (
            <div key={message.id} className={`message ${message.type} ${message.isError ? 'error' : ''}`}>
              <div className="message-content">
                <div className="message-text">{message.content}</div>
                <div className="message-time">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
              {message.type === 'ai' && !message.isError && (
                <button
                  className="speak-button"
                  onClick={() => speakText(message.content)}
                  title="Speak this message"
                >
                  🔊
                </button>
              )}
            </div>
          ))}
          {currentTranscript && (
            <div className="message user listening">
              <div className="message-content">
                <div className="message-text">{currentTranscript}</div>
                <div className="listening-indicator">Listening...</div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Voice Controls */}
      <div className="voice-controls">
        {!isSupported ? (
          <div className="unsupported-message">
            <p>Voice features not supported in this browser.</p>
            <p>Please use Chrome, Edge, or Safari for the best experience.</p>
          </div>
        ) : !permissionGranted ? (
          <div className="permission-message">
            <button className="permission-button" onClick={requestMicrophonePermission}>
              🎤 Allow Microphone Access
            </button>
            <p>AURA needs microphone access to hear you speak.</p>
          </div>
        ) : (
          <div className="mic-container">
            <button
              className={`mic-button ${isListening ? 'listening' : ''} ${isProcessing ? 'processing' : ''}`}
              onClick={toggleListening}
              disabled={!isSupported}
              title={isListening ? 'Click to stop' : 'Click to speak'}
            >
              <div className="mic-icon">
                {isListening ? '🔴' : isProcessing ? '🤔' : '🎤'}
              </div>
              <div className="mic-status">
                {isListening ? 'Listening...' : isProcessing ? 'Thinking...' : 'Click to Speak'}
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <p>© 2025 AURA — Free Voice AI Companion</p>
      </footer>
    </div>
  );
};

export default VoiceChatApp;