import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-hot-toast';
import GroupInfoModal from '../components/modals/GroupInfoModal';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './Messenger.css';

export default function Messenger() {
  const { user } = useUser();
  const [conversations, setConversations] = useState([]);
  
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [activeConvoId, setActiveConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [typingData, setTypingData] = useState({}); // { conversationId: username }
  const [unreadMap, setUnreadMap] = useState({}); // { conversationId: count }
  const [isGroupInfoOpen, setIsGroupInfoOpen] = useState(false);
  const [sharedLocations, setSharedLocations] = useState({}); // { [userId]: { lat, lng, username } }
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { resolvedTheme } = useTheme();
  const typingTimeoutRef = useRef(null);
  const locationIntervalRef = useRef(null);
  const fileInputRef = useRef(null);
  const activeConvoIdRef = useRef(null);

  const socketRef = useRef();
  const messagesEndRef = useRef(null);
  const token = localStorage.getItem('roammate_token');
  const currentUserId = user?.id || user?._id;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    activeConvoIdRef.current = activeConvoId;
  }, [activeConvoId]);

  const fetchConversations = useCallback(async () => {
    try {
      setLoadingConvos(true);
      const { data } = await axios.get(`${API_BASE_URL}/messages/conversations`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('roammate_token')}` }
      });
      setConversations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load conversations');
    } finally {
      setLoadingConvos(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();

    if (user) {
      socketRef.current = io(getServerBaseUrl());
      socketRef.current.emit('register_user', currentUserId);

      socketRef.current.on('receiveMessage', (msg) => {
        if (msg.conversationId === activeConvoIdRef.current) {
          setMessages(prev => [...prev, msg]);
        } else {
          setUnreadMap(prev => ({ ...prev, [msg.conversationId]: (prev[msg.conversationId] || 0) + 1 }));
        }

        setConversations(prev => prev.map(c =>
          c.conversationId === msg.conversationId
            ? { ...c, lastMessage: msg.content || 'Media attachment', timestamp: msg.createdAt }
            : c
        ));
      });

      socketRef.current.on('online_users', (users) => {
        setOnlineUsers(Array.isArray(users) ? users : []);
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

      socketRef.current.on('receive_location', (data) => {
        if (data.conversationId === activeConvoIdRef.current) {
          setSharedLocations(prev => ({
            ...prev,
            [data.userId]: { lat: data.lat, lng: data.lng, username: data.username }
          }));
        }
      });

      socketRef.current.on('participant_stopped_location', (data) => {
        if (data.conversationId === activeConvoIdRef.current) {
          setSharedLocations(prev => {
            const next = { ...prev };
            delete next[data.userId];
            return next;
          });
        }
      });

      socketRef.current.emit('get_online_users');

      return () => {
        if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
        socketRef.current?.disconnect();
      };
    }
  }, [user, currentUserId, fetchConversations]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChat = async (convo) => {
    setActiveConvoId(convo.conversationId);
    setSharedLocations({});
    try {
      const { data } = await axios.get(`${API_BASE_URL}/messages/${convo.conversationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(Array.isArray(data) ? data : []);
      setUnreadMap(prev => {
        const next = { ...prev };
        delete next[convo.conversationId];
        return next;
      });
      socketRef.current?.emit('joinRoom', convo.conversationId);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Could not load chat history');
    }
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeConvoId) return;

    try {
      await axios.post(`${API_BASE_URL}/messages`, {
        conversationId: activeConvoId,
        content: inputText
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInputText('');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to send message');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeConvoId) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const uploadRes = await axios.post(`${API_BASE_URL}/users/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      const mediaUrl = uploadRes.data.url;

      await axios.post(`${API_BASE_URL}/messages`, {
        conversationId: activeConvoId,
        content: '',
        mediaUrl
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to upload media');
    } finally {
      setIsUploading(false);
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
  
  const handleToggleLocation = () => {
    if (isSharingLocation) {
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
      socketRef.current.emit('stop_location', { conversationId: activeConvoId, userId: user.id || user._id });
      setIsSharingLocation(false);
      setSharedLocations(prev => {
        const next = {...prev};
        delete next[user.id || user._id];
        return next;
      });
    } else {
      if (!navigator.geolocation) return alert('Geolocation not supported');
      setIsSharingLocation(true);
      const sendLoc = () => {
        navigator.geolocation.getCurrentPosition(pos => {
           socketRef.current.emit('share_location', {
             conversationId: activeConvoId,
             userId: user.id || user._id,
             username: user.username,
             lat: pos.coords.latitude,
             lng: pos.coords.longitude
           });
           setSharedLocations(prev => ({
            ...prev,
            [user.id || user._id]: { lat: pos.coords.latitude, lng: pos.coords.longitude, username: 'You' }
           }));
        });
      };
      sendLoc();
      locationIntervalRef.current = setInterval(sendLoc, 10000); // 10 seconds
    }
  };

  const activeConvo = conversations.find(c => c.conversationId === activeConvoId);
  const filteredConversations = conversations.filter(c => 
    c.name?.toLowerCase().includes(chatSearchQuery.toLowerCase())
  );

  const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <div className="messenger-layout">
      <div className="messenger-container max-w-7xl mx-auto animate-fade-in">
        <aside className="messenger-sidebar glass-panel">
          <div className="messenger-tabs" style={{padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--lp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <h3 style={{color: 'var(--lp-text)', margin: 0, fontFamily: 'var(--font-headline)', fontWeight: '800'}}>Chats</h3>
            <span style={{fontSize: '0.75rem', color: '#10b981', fontWeight: 700}}>
              {onlineUsers.length} online
            </span>
          </div>

          <div className="messenger-search-wrapper" style={{ padding: '0.75rem 1rem' }}>
            <input 
              type="text" 
              placeholder="Search chat groups..." 
              value={chatSearchQuery}
              onChange={e => setChatSearchQuery(e.target.value)}
              className="chat-search-input"
              style={{
                width: '100%', padding: '0.65rem 1rem', borderRadius: '10px', 
                border: '1px solid var(--lp-border)', background: 'rgba(255,255,255,0.02)',
                color: 'var(--lp-text)', outline: 'none', fontSize: '0.9rem', fontWeight: '600'
              }}
            />
          </div>

          <div className="msg-chat-list no-scrollbar">
              {loadingConvos ? (
                <p style={{padding: '1rem', color: 'var(--lp-text-secondary)', fontSize: '0.9rem', textAlign: 'center'}}>Loading conversations...</p>
              ) : filteredConversations.length > 0 ? filteredConversations.map(c => (
                <div key={c.conversationId} className={`chat-list-item ${c.conversationId === activeConvoId ? 'active' : ''}`} onClick={() => loadChat(c)}>
                   <div className="chat-avatar-wrapper">
                      <div className="chat-avatar">
                         <img src={c.photoUrl || "https://ui-avatars.com/api/?name=" + c.name} alt="Avatar" />
                      </div>
                   </div>
                   <div className="chat-item-content">
                      <div className="chat-item-header">
                         <h4>{c.name}</h4>
                         <span className="chat-time">{c.timestamp ? new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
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
                <p style={{padding: '1rem', color: 'var(--lp-text-secondary)', fontSize: '0.9rem', textAlign: 'center'}}>No matching chats.</p>
              )}
          </div>
        </aside>

        <section className="messenger-main glass-panel">
          {activeConvoId ? (
            <>
              <header className="active-chat-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderBottom: '1px solid var(--lp-border)'}}>
                 <div className="chat-header-info" onClick={() => setIsGroupInfoOpen(true)} style={{cursor: 'pointer', display: 'flex', alignItems: 'center'}}>
                    <img src={activeConvo?.photoUrl || "https://ui-avatars.com/api/?name=" + activeConvo?.name} alt="Group" style={{width: 42, height: 42, borderRadius: '50%', marginRight: '12px', objectFit: 'cover'}} />
                    <div>
                      <h3 style={{margin:0, color: 'var(--lp-text)', fontFamily: 'var(--font-headline)', fontWeight: '800'}}>{activeConvo?.name}</h3>
                      {activeConvo?.isGroup && <p style={{fontSize: '0.8rem', color: 'var(--lp-text-secondary)', marginTop: 0}}>Tap here for group info</p>}
                    </div>
                 </div>
                 
                 {activeConvo?.isGroup && activeConvo?.status !== 'completed' && (
                    <button 
                      onClick={handleToggleLocation}
                      style={{background: isSharingLocation ? 'rgba(239, 68, 68, 0.15)' : 'var(--lp-primary-dim)', border: 'none', padding: '0.6rem', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isSharingLocation ? '#ef4444' : 'var(--lp-primary)'}}
                      title={isSharingLocation ? "Stop Sharing Location" : "Share Live Location"}
                    >
                      <span className="material-symbols-outlined">{isSharingLocation ? "location_off" : "my_location"}</span>
                    </button>
                 )}
              </header>

              {Object.keys(sharedLocations).length > 0 && (
                 <div style={{width: '100%', height: '140px', background: 'var(--surface-container-high)', overflow: 'hidden', borderBottom: '1px solid var(--lp-border)'}}>
                   <MapContainer center={[Object.values(sharedLocations)[0].lat, Object.values(sharedLocations)[0].lng]} zoom={13} style={{height: '100%', width: '100%'}} zoomControl={false} className={resolvedTheme === 'dark' ? 'osm-dark-map' : ''}>
                      <TileLayer url={tileUrl} />
                      {Object.values(sharedLocations).map((loc, i) => (
                        <Marker key={i} position={[loc.lat, loc.lng]}>
                           <Popup>{loc.username}</Popup>
                        </Marker>
                      ))}
                   </MapContainer>
                 </div>
              )}

              <div className="message-thread no-scrollbar">
                  {messages.map(m => {
                    const senderObj = typeof m.senderId === 'object' && m.senderId !== null ? m.senderId : null;
                    const senderIdValue = senderObj ? senderObj._id : m.senderId;
                    const senderName = senderObj?.username || 'Traveler';
                    const isMine = senderIdValue === currentUserId;
                    return (
                       <div key={m._id} className={`msg-row ${isMine ? 'sent' : 'received'}`}>
                          {!isMine && <img src={senderObj?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(senderName)}`} alt="U" className="msg-avatar" />}
                          <div className="msg-content-wrapper">
                             <div className={`msg-bubble ${isMine ? 'sent' : 'received'}`} style={{padding: m.mediaUrl ? '0.5rem' : '0.8rem 1rem'}}>
                               {m.mediaUrl && <img src={m.mediaUrl} alt="attachment" style={{maxWidth: '100%', borderRadius: '8px', marginBottom: m.content ? '8px' : '0'}} />}
                               {m.content && <span>{m.content}</span>}
                             </div>
                             {isMine ? (
                               <div className="msg-meta-sent">
                                 <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                                 <span className="material-symbols-outlined tick-icon">done_all</span>
                               </div>
                             ) : (
                               <span className="msg-meta">{senderName + ' • '}{new Date(m.createdAt).toLocaleTimeString()}</span>
                             )}
                          </div>
                       </div>
                    );
                 })}
                 <div ref={messagesEndRef} />
              </div>

              <footer className="chat-footer">
                {activeConvo?.status === 'completed' ? (
                  <div style={{width: '100%', textAlign: 'center', padding: '1rem', background: 'rgba(0, 0, 0, 0.05)', color: 'var(--lp-text-secondary)', borderRadius: '8px'}}>
                    <span className="material-symbols-outlined" style={{verticalAlign: 'middle', marginRight: '8px'}}>auto_awesome</span>
                    This trip has been completed. The chat is now locked and archived.
                  </div>
                ) : (
                  <>
                    {typingData[activeConvoId] && (
                      <p style={{fontSize: '0.75rem', color: 'var(--lp-text-secondary)', padding: '0 1rem', margin: '0 0 0.5rem 0', fontStyle: 'italic'}}>{typingData[activeConvoId]} is typing...</p>
                    )}
                    <form className="chat-input-wrapper" onSubmit={sendMessage} style={{display: 'flex', alignItems: 'center'}}>
                      <button 
                        type="button" 
                        className="icon-btn" 
                        style={{color: 'var(--lp-text-secondary)', marginRight: '8px', cursor: 'pointer', background: 'transparent', border: 'none'}}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                      >
                        <span className="material-symbols-outlined">{isUploading ? 'hourglass_empty' : 'image'}</span>
                      </button>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        style={{display: 'none'}} 
                        accept="image/*" 
                        onChange={handleFileUpload} 
                      />
                      <input className="chat-textarea no-scrollbar" style={{outline: 'none', background: 'transparent', flex: 1}} value={inputText} onChange={handleTyping} placeholder="Type a message..." />
                      <button type="submit" className="chat-send-btn primary-gradient"><span className="material-symbols-outlined">send</span></button>
                    </form>
                  </>
                )}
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
