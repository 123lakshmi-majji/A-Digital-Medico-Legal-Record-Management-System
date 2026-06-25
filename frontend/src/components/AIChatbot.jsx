import React, { useState, useRef, useEffect } from 'react';

const AIChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);

  // Initial greeting message
  const initialMessage = {
    sender: 'ai',
    text: '👋 Hi! I\'m your AI assistant for all modules. Ask me anything about Doctors, Patients, Admin, Forensics, Court, Lab, or Police. How can I help?'
  };

  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---- Reset chat to initial state ----
  const resetChat = () => {
    setMessages([initialMessage]);
    setInput('');
    setLoading(false);
  };

  // ---- Close handler: reset and close ----
  const handleClose = () => {
    resetChat();
    setIsOpen(false);
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMsg = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: input,
          history: messages.slice(-5).map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }))
        })
      });
      const data = await response.json();
      if (data.answer) {
        setMessages(prev => [...prev, { sender: 'ai', text: data.answer }]);
      } else {
        setMessages(prev => [...prev, { sender: 'ai', text: '⚠️ Sorry, no answer received. Try again.' }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { sender: 'ai', text: '🔌 Connection error. Is the backend running on port 3001?' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  // ===== BRIGHT NEW GRADIENT (neon magenta → yellow → cyan) =====
  const brightGradient = ['#8c19cb', '#f2e27c', '#e46df1'];
  const secondaryColor = '#f8fafc';
  const accentColor = '#ee9ee1';

  const animations = `
    @keyframes softBounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }
    @keyframes wavePulse {
      0% {
        transform: scale(1);
        opacity: 0.8;
      }
      100% {
        transform: scale(1.6);
        opacity: 0.5;
      }
    }
  `;

  return (
    <>
      <style>{animations}</style>

      {/* Wrapper for button + wave rings */}
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        {/* Wave rings */}
        <div
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${brightGradient[0]}80, ${brightGradient[1]}40)`,
            animation: 'wavePulse 2s ease-out infinite',
            pointerEvents: 'none'
          }}
        />
        <div
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${brightGradient[2]}80, transparent)`,
            animation: 'wavePulse 2s ease-out infinite 0.6s',
            pointerEvents: 'none'
          }}
        />

        {/* Floating Button */}
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'relative',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${brightGradient[0]}, ${brightGradient[1]}, ${brightGradient[2]})`,
            color: 'white',
            fontSize: '26px',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 8px 20px #8c19cb, 0 8px 20px #f2e27c, 0 8px 20px #e46df1',
            transition: 'transform 0.2s, box-shadow 0.2s',
            animation: 'softBounce 2s ease-in-out infinite',
            zIndex: 1,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.08)';
            e.currentTarget.style.boxShadow = '0 12px 28px rgb(239, 243, 22)';
            e.currentTarget.style.animation = 'none';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 8px 20px rgb(230, 9, 171)';
            e.currentTarget.style.animation = 'softBounce 2s ease-in-out infinite';
          }}
        >
          🤖
        </button>
      </div>

      {/* Chat Modal */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '100px',
            right: '24px',
            width: '400px',
            maxWidth: 'calc(100vw - 48px)',
            height: '560px',
            maxHeight: 'calc(100vh - 140px)',
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 10001,
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: `linear-gradient(135deg, ${brightGradient[0]}, ${brightGradient[1]}, ${brightGradient[2]})`,
              color: 'white',
              padding: '16px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontWeight: 600,
              fontSize: '1rem',
            }}
          >
            <span>AI Assistant</span>
            <button
              onClick={handleClose}
              style={{ background: 'none', border: 'none', color: 'white', fontSize: '22px', cursor: 'pointer', opacity: 0.8 }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = 0.8}
            >
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px',
              backgroundColor: secondaryColor,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  maxWidth: '85%',
                  padding: '10px 14px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  lineHeight: 1.4,
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  background:
                    msg.sender === 'user'
                      ? `linear-gradient(135deg, ${brightGradient[0]}, ${brightGradient[1]})`
                      : '#ffffff',
                  color: msg.sender === 'user' ? '#ffffff' : '#3a3b1e',
                  boxShadow: msg.sender === 'user' ? 'none' : '0 1px 2px rgba(0,0,0,0.05)',
                  border: msg.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                }}
              >
                {msg.text}
              </div>
            ))}
            {loading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#ffffff',
                  padding: '10px 14px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontStyle: 'italic',
                  color: '#8a8b64',
                  border: '1px solid #e2e8f0',
                }}
              >
                🤔 AI is thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div
            style={{
              display: 'flex',
              padding: '12px 16px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              gap: '8px',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask anything..."
              disabled={loading}
              style={{
                flex: 1,
                padding: '10px 16px',
                borderRadius: '40px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                fontSize: '14px',
                backgroundColor: '#ffffff',
                transition: 'border 0.2s',
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = brightGradient[0]}
              onBlur={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              style={{
                background: `linear-gradient(135deg, ${brightGradient[0]}, ${brightGradient[1]})`,
                color: 'white',
                border: 'none',
                borderRadius: '40px',
                padding: '0 20px',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '14px',
                transition: 'opacity 0.2s, background 0.2s',
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = `linear-gradient(135deg, ${accentColor}, ${brightGradient[1]})`)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = `linear-gradient(135deg, ${brightGradient[0]}, ${brightGradient[1]})`)
              }
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatbot;