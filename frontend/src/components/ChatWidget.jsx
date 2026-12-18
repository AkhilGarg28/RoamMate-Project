import { useState, useEffect, useRef } from 'react';
import { Sparkles, RotateCcw, X, User, Send } from 'lucide-react';
import { API_BASE_URL } from '../services/apiBase';
import './ChatWidget.css';

const WELCOME_MESSAGE = 'Hi! I\'m your RoamMate travel assistant. Ask me anything about travel destinations, tips, or planning your next adventure!';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        role: 'assistant',
        text: WELCOME_MESSAGE
      }]);
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsTyping(true);
    setError(null);

    try {
      const token = localStorage.getItem('roammate_token');
      if (!token) {
        throw new Error('auth_required');
      }

      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: userMessage,
          history: messages.slice(-10)
        })
      });

      const data = await response.json();

      // Handle auth failures explicitly
      if (response.status === 401 || response.status === 400) {
        throw new Error('auth_required');
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to get response');
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        text: data.data?.response || 'I could not generate a response right now.'
      }]);
      setError(null);
    } catch (error) {
      console.error('Chat error:', error);

      let errorMessage = 'Sorry, I encountered an error. Please try again.';

      if (error.message === 'auth_required' || error.message?.includes('log in')) {
        errorMessage = '🔒 Your session has expired. Please log in again to use the chat.';
        // Clear the stale token so user is redirected to login
        localStorage.removeItem('roammate_token');
        localStorage.removeItem('roammate_user');
      } else if (error.message?.includes('Network Error') || error.code === 'ERR_NETWORK') {
        errorMessage = 'Connection lost. Please check your internet.';
      } else if (error.message?.includes('quota') || error.message?.includes('limit')) {
        errorMessage = 'AI service temporarily unavailable. Please try again later.';
      } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMessage = 'Request timed out. Please try again.';
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        text: errorMessage
      }]);
      setError(errorMessage);
    } finally {
      setIsTyping(false);
    }
  };

  const handleReset = () => {
    setMessages([{
      role: 'assistant',
      text: WELCOME_MESSAGE
    }]);
    setError(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="chat-bubble"
          onClick={() => setIsOpen(true)}
          aria-label="Open travel assistant"
        >
          <span className="chat-bubble-icon" aria-hidden="true">
            <Sparkles size={15} strokeWidth={2} />
          </span>
          <span className="chat-bubble-copy">
            <strong>RoamMate AI</strong>
            <span>— Create custom trip itinerary</span>
          </span>
        </button>
      )}

      {isOpen && (
        <div className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-info">
              <Sparkles size={20} strokeWidth={1.75} />
              <div>
                <h3>RoamMate AI</h3>
                <span className="status-indicator">{error ? 'Error' : 'Online'}</span>
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                onClick={handleReset}
                className="btn-icon"
                title="Reset conversation"
              >
                <RotateCcw size={15} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="btn-icon"
                title="Close chat"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`message ${msg.role === 'user' ? 'message-user' : 'message-bot'}`}
              >
                {msg.role !== 'user' && (
                  <div className="message-avatar">
                    <Sparkles size={15} strokeWidth={1.75} />
                  </div>
                )}
                <div className="message-content">
                  <p>{msg.text}</p>
                </div>
                {msg.role === 'user' && (
                  <div className="message-avatar message-avatar-user">
                    <User size={15} strokeWidth={1.75} />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="message message-bot">
                <div className="message-avatar">
                  <Sparkles size={15} strokeWidth={1.75} />
                </div>
                <div className="message-content typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-container">
            <input
              type="text"
              placeholder="Ask me anything about travel..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isTyping}
              className="chat-input"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="btn-send"
              aria-label="send"
            >
              <Send size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
