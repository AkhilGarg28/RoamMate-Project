import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useUser } from '../context/UserContext';
import GroupInfoModal from '../components/modals/GroupInfoModal';
import './Messenger.css';

export default function Messenger() {
  const { user } = useUser();
  const [conversations, setConversations] = useState([]);
  
  const [activeConvoId, setActiveConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingData, setTypingData] = useState({}); // { conversationId: username }
  const [unreadMap, setUnreadMap] = useState({}); // { conversationId: count }
  const [isGroupInfoOpen, setIsGroupInfoOpen] = useState(false);
  const typingTimeoutRef = useRef(null);
  
  const socketRef = useRef();
  const messagesEndRef = useRef(null);
  const token = localStorage.getItem('roammate_token');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    // 1. Fetch Conversations
    fetchConversations();

    // 2. Connect Socket
    if (user) {
      socketRef.current = io('http://localhost:5000');
      socketRef.current.emit('register_user', user._id);
      
      socketRef.current.on('receiveMessage', (msg) => {
        setMessages(prev => {
          // only add if it belongs to currently active conversation or we can update the list
          if (msg.conversationId === activeConvoId) {
             return [...prev, msg];
          }
          return prev;
        });
        
        setConversations(prev => prev.map(c => 
          c.conversationId === msg.conversationId ? { ...c, lastMessage: msg.content, timestamp: msg.createdAt } : c
        ));

        if (msg.conversationId !== activeConvoId) {
           setUnreadMap(prev => ({...prev, [msg.conversationId]: (prev[msg.conversationId] || 0) + 1 }));
        }
      });

      socketRef.current.on('online_users', (users) => {
        setOnlineUsers(users);
      });

      socketRef.current.on('typing', ({ conversationId, username }) => {
        setTypingData(prev => ({ ...prev, [conversationId]: username }));
      });

      socketRef.current.on('stop_typing', ({ conversationId }) => {
        setTypingData(prev => {
           const next = { ...prev };
           delete next[conversationId];
           return next;
        });
      });

      // Request online users on connect
      socketRef.current.emit('get_online_users');

      return () => socketRef.current.disconnect();
    }
  }, [user, activeConvoId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/messages/conversations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadChat = async (convo) => {
    setActiveConvoId(convo.conversationId);
    try {
      const { data } = await axios.get(`http://localhost:5000/api/messages/${convo.conversationId}`, {
         headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(data);
      setUnreadMap(prev => {
        const next = {...prev};
        delete next[convo.conversationId];
        return next;
      });
      socketRef.current.emit('joinRoom', convo.conversationId);
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeConvoId) return;

    try {
      await axios.post('http://localhost:5000/api/messages', {
        conversationId: activeConvoId,
        content: inputText
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInputText('');
    } catch (err) {
      console.error(err);
    }
  };
  const handleTyping = (e) => {
    setInputText(e.target.value);
    if (!activeConvoId || !socketRef.current) return;
    
    socketRef.current.emit('typing', { conversationId: activeConvoId, username: user.username });
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit('stop_typing', { conversationId: activeConvoId, username: user.username });
    }, 2000);
  };
  const activeConvo = conversations.find(c => c.conversationId === activeConvoId);

  return (
    <div className="messenger-layout">
      <div className="messenger-container max-w-7xl mx-auto">
        <aside className="messenger-sidebar">
          <div className="messenger-tabs glass-panel" style={{padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)'}}>
            <h3 style={{color: 'white', margin: 0}}>Active Conversations</h3>
          </div>

          <div className="msg-chat-list no-scrollbar">
              {conversations.length > 0 ? conversations.map(c => (
                <div key={c.conversationId} className={`chat-list-item ${c.conversationId === activeConvoId ? 'active' : ''}`} onClick={() => loadChat(c)}>
                   <div className="chat-avatar-wrapper">
                      <div className="chat-avatar">
                         <img src={c.photoUrl || "https://ui-avatars.com/api/?name=" + c.name} alt="Avatar" />
                      </div>
                   </div>
                   <div className="chat-item-content">
                      <div className="chat-item-header">
                         <h4>{c.name}</h4>
                         <span className="chat-time">{c.timestamp ? new Date(c.timestamp).toLocaleTimeString() : ''}</span>
                      </div>
                      {c.isGroup && <p className="chat-members-count" style={{fontSize: '0.75rem', color: 'var(--lp-primary)', marginTop: '-4px', marginBottom: '4px'}}>{c.membersCount} members active</p>}
                       <p className={`chat-preview ${unreadMap[c.conversationId] > 0 ? 'unread' : ''}`}>
                         {typingData[c.conversationId] ? (
                           <span style={{fontStyle: 'italic', color: 'var(--lp-primary)'}}>{typingData[c.conversationId]} is typing...</span>
                         ) : (
                           c.lastMessage
                         )}
                       </p>
                    </div>
                    {unreadMap[c.conversationId] > 0 && <span className="chat-unread-count" style={{marginLeft: 'auto'}}>{unreadMap[c.conversationId]}</span>}
                 </div>
              )) : (
                <p style={{padding: '1rem', color: '#64748B'}}>No active conversations yet.</p>
              )}
          </div>
        </aside>

        <section className="messenger-main">
          {activeConvoId ? (
            <>
              <header className="active-chat-header glass-panel" onClick={() => setIsGroupInfoOpen(true)}>
                 <div className="chat-header-info">
                    <img src={activeConvo?.photoUrl || "https://ui-avatars.com/api/?name=" + activeConvo?.name} alt="Group" style={{width: 40, height: 40, borderRadius: '50%'}} />
                    <div>
                      <h2>{activeConvo?.name}</h2>
                      {activeConvo?.isGroup && <p style={{fontSize: '0.8rem', color: 'var(--lp-text-secondary)', marginTop: 0}}>Tap here for group info</p>}
                    </div>
                 </div>
              </header>

              <div className="message-thread no-scrollbar">
                 {messages.map(m => {
                    const isMine = m.senderId._id === user?._id || m.senderId === user?._id;
                    return (
                       <div key={m._id} className={`msg-row ${isMine ? 'sent' : 'received'}`}>
                          {!isMine && <img src={m.senderId.profilePhoto || "https://ui-avatars.com/api/?name=" + m.senderId.username} alt="U" className="msg-avatar" />}
                          <div className="msg-content-wrapper">
                             <div className={`msg-bubble ${isMine ? 'sent' : 'received'}`}>{m.content}</div>
                             {isMine ? (
                               <div className="msg-meta-sent">
                                 <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                                 <span className="material-symbols-outlined tick-icon">done_all</span>
                               </div>
                             ) : (
                               <span className="msg-meta">{m.senderId.username + ' • '}{new Date(m.createdAt).toLocaleTimeString()}</span>
                             )}
                          </div>
                       </div>
                    );
                 })}
                 <div ref={messagesEndRef} />
              </div>

              <footer className="chat-footer">
                {typingData[activeConvoId] && (
                  <p style={{fontSize: '0.75rem', color: 'var(--lp-text-secondary)', padding: '0 1rem', margin: '0 0 0.5rem 0', fontStyle: 'italic'}}>{typingData[activeConvoId]} is typing...</p>
                )}
                <form className="chat-input-wrapper" onSubmit={sendMessage}>
                  <input className="chat-textarea no-scrollbar" style={{outline: 'none', background: 'transparent'}} value={inputText} onChange={handleTyping} placeholder="Type a message..." />
                  <button type="submit" className="chat-send-btn primary-gradient"><span className="material-symbols-outlined">send</span></button>
                </form>
              </footer>
            </>
          ) : (
            <div style={{display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--lp-text-secondary)'}}>
               <h3>Select a conversation to start chatting.</h3>
            </div>
          )}
        </section>
      </div>

      {isGroupInfoOpen && activeConvo && activeConvo.isGroup && (
         <GroupInfoModal 
           tripId={activeConvo.conversationId} 
           onClose={() => setIsGroupInfoOpen(false)} 
         />
      )}
    </div>
  );
}
