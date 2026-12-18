import { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './ChatMessenger.css';

const API_URL = `${API_BASE_URL}/trips`;
const SOCKET_URL = getServerBaseUrl();

function ChatMessenger({ trip, user, onClose }) {
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const socketRef = useRef(null);
  const currentUserId = user?.id || user?._id;
  const hostId = trip?.createdBy?._id || trip?.createdBy || trip?.hostId?._id || trip?.hostId;
  const isHost = Boolean(currentUserId && hostId && currentUserId === hostId);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchChat = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        const res = await axios.get(`${API_URL}/${trip._id}/chat`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data);
      } catch (err) {
        if (err.response?.status === 403) {
           setAccessDenied(true);
           setErrorMessage(err.response.data.error);
        }
      }
    };
    fetchChat();

    if (!accessDenied) {
      const newSocket = io(SOCKET_URL);
      socketRef.current = newSocket;

      newSocket.emit('register_user', currentUserId);
      newSocket.emit('join_trip_chat', trip._id);

      newSocket.on('receive_message', (msg) => {
        setMessages(prev => [...prev, { ...msg, senderId: { _id: msg.senderId, username: 'User' }}]);
      });

      return () => newSocket.close();
    }
  }, [trip._id, accessDenied, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputVal.trim() || !socketRef.current) return;

    socketRef.current.emit('send_message', {
      tripId: trip._id,
      senderId: currentUserId,
      content: inputVal
    });
    
    setInputVal('');
  };

  const handleAcceptRequest = async (requesterId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_URL}/${trip._id}/respond`, { requesterId, action: 'accept' }, {
         headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Accepted request!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to accept request');
    }
  };

  return (
    <div className="messenger-panel glass-panel">
      <div className="messenger-header">
        <div>
          <h3>{trip.locationName} Chat</h3>
        </div>
        <button onClick={onClose} className="messenger-close" aria-label="Close chat">
          <X size={20} />
        </button>
      </div>
      
      <div className="messenger-body">
        {accessDenied ? (
           <div className="messenger-denied">
             <p>{errorMessage}</p>
             <p className="messenger-denied-note">You can only access this chat once your join request is accepted.</p>
           </div>
        ) : (
          <>
             {isHost && trip.pendingRequests && trip.pendingRequests.length > 0 && (
                <div className="join-request-card">
                  <h4>Pending Requests</h4>
                  {trip.pendingRequests.map(req => (
                     <div key={req._id} className="join-request-row">
                        <span><strong>{req.userId?.username || 'Unknown User'}</strong>: "{req.message}"</span>
                        <button className="btn btn-outline join-accept-btn" onClick={() => handleAcceptRequest(req.userId?._id)}>Accept</button>
                     </div>
                  ))}
                </div>
             )}
             
             {messages.map((msg, i) => (
               <div key={i} className={`message ${(msg.senderId?._id || msg.senderId) === currentUserId ? 'message-out' : 'message-in'}`}>
                 <div className="message-sender">
                   {msg.senderId?.username || 'Traveler'}
                 </div>
                 {msg.content}
               </div>
             ))}
             <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {!accessDenied && (
        <form className="messenger-footer" onSubmit={handleSend}>
          <input 
            type="text" 
            className="messenger-input" 
            placeholder="Type a message..." 
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
          />
          <button type="submit" className="btn btn-primary messenger-send" aria-label="Send message">
            <Send size={18} />
          </button>
        </form>
      )}
    </div>
  );
}

export default ChatMessenger;
