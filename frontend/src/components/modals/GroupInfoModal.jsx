import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useUser } from '../../context/UserContext';
import './GroupInfoModal.css';

export default function GroupInfoModal({ tripId, onClose }) {
  const { user } = useUser();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [expenses, setExpenses] = useState([]);
  const [expenseForm, setExpenseForm] = useState({ title: '', amount: '' });
  const [isGenerating, setIsGenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrip = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        const res = await axios.get(`http://localhost:5000/api/trips/${tripId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTrip(res.data);
      } catch (err) {
        console.error("Failed to load group info", err);
        toast.error("Failed to load group details.");
      } finally {
        setLoading(false);
      }
    };

    const fetchExpenses = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        const res = await axios.get(`http://localhost:5000/api/trips/${tripId}/expenses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setExpenses(res.data);
      } catch (err) {
        console.error("Failed to load expenses", err);
      }
    };

    if (tripId) {
      fetchTrip();
      fetchExpenses();
    }
  }, [tripId]);

  const leaveTrip = async () => {
    if (window.confirm("Are you sure you want to leave this chat group? You will be removed from the trip.")) {
       try {
         const token = localStorage.getItem('roammate_token');
         await axios.post(`http://localhost:5000/api/trips/${tripId}/leave`, {}, {
           headers: { Authorization: `Bearer ${token}` }
         });
         toast.success("You have left the trip.");
         onClose();
         window.location.reload(); // Quick reset to clean chat bounds
       } catch (err) {
         toast.error(err.response?.data?.error || "Failed to leave trip");
       }
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) return;
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`http://localhost:5000/api/trips/${tripId}/expenses`, {
        title: expenseForm.title,
        amount: Number(expenseForm.amount)
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh expenses
      const expRes = await axios.get(`http://localhost:5000/api/trips/${tripId}/expenses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExpenses(expRes.data);
      setExpenseForm({ title: '', amount: '' });
      toast.success('Expense added');
    } catch (err) {
      toast.error('Failed to add expense');
    }
  };

  const handleSettleExpense = async (expenseId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.put(`http://localhost:5000/api/trips/${tripId}/expenses/${expenseId}/settle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh expenses
      const expRes = await axios.get(`http://localhost:5000/api/trips/${tripId}/expenses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExpenses(expRes.data);
      toast.success('Expense settled');
    } catch (err) {
      toast.error('Failed to settle expense');
    }
  };

  const handleGenerateItinerary = async () => {
    setIsGenerating(true);
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`http://localhost:5000/api/trips/${tripId}/itinerary`, { days: 3 }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTrip(prev => ({ ...prev, itinerary: res.data.itinerary }));
      toast.success('AI Itinerary Generated!');
    } catch (err) {
      toast.error('Failed to generate itinerary');
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="group-info-overlay" onClick={onClose}>
        <div className="group-info-modal" onClick={e => e.stopPropagation()}>
           <h3 style={{color: 'var(--lp-text)'}}>Loading group details...</h3>
        </div>
      </div>
    );
  }

  if (!trip) return null;

  // Aggregate and format all users safely handling host injections
  const allMembers = [trip.createdBy, ...trip.acceptedMembers].filter(Boolean);

  return (
    <div className="group-info-overlay" onClick={onClose}>
      <div className="group-info-modal glass-panel" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="group-info-header">
           <img src={trip.imageUrl || "https://ui-avatars.com/api/?name=" + trip.locationName} alt="Cover" className="group-cover" />
           <div className="group-title-layer">
              <h2>{trip.title || trip.locationName}</h2>
              <p className="subtitle">{trip.locationName}</p>
           </div>
        </div>

        <div style={{ display: 'flex', background: 'var(--lp-card)', padding: '0 1.5rem', borderBottom: '1px solid var(--lp-border)' }}>
          <button 
            className={`dash-tab ${activeTab === 'details' ? 'active' : ''}`}
            onClick={() => setActiveTab('details')}
            style={{flex: 1, textAlign: 'center', background: 'transparent'}}
          >
            Details
          </button>
          <button 
            className={`dash-tab ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
            style={{flex: 1, textAlign: 'center', background: 'transparent'}}
          >
            Expenses
          </button>
          <button 
            className={`dash-tab ${activeTab === 'itinerary' ? 'active' : ''}`}
            onClick={() => setActiveTab('itinerary')}
            style={{flex: 1, textAlign: 'center', background: 'transparent'}}
          >
            Itinerary
          </button>
        </div>

        <div className="group-info-body no-scrollbar">
           
           {activeTab === 'details' && (
             <>
               <div className="group-stats-grid">
              <div className="group-stat-box">
                <span className="material-symbols-outlined">calendar_month</span>
                <span>{new Date(trip.date).toLocaleDateString()}</span>
              </div>
              <div className="group-stat-box">
                <span className="material-symbols-outlined">payments</span>
                <span>₹{trip.budget || 0}</span>
              </div>
              <div className="group-stat-box">
                <span className="material-symbols-outlined">groups</span>
                <span>{allMembers.length} Members</span>
              </div>
           </div>

           <div className="group-desc-box">
              <h4>Description</h4>
              <p>{trip.description || 'No description provided.'}</p>
           </div>

           <div className="group-members-section">
              <h4>Group Members</h4>
              <div className="members-list">
                 {allMembers.map(m => (
                    <div key={m._id} className="member-card">
                       <img src={m.profilePhoto || "https://ui-avatars.com/api/?name=" + m.username} alt="User" className="member-avatar" />
                       <div className="member-details">
                          <p className="member-name">{m.name}</p>
                          <p className="member-username">@{m.username}</p>
                          {m.bio && <p className="member-bio">{m.bio}</p>}
                       </div>
                       <div className="member-actions">
                          <Link to={`/user/${m._id}`} className="member-action-btn view">View Profile</Link>
                          {(user._id || user.id) !== m._id && <button className="member-action-btn dm" onClick={() => toast.info('Direct Messaging coming soon!')}>Message</button>}
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Leave Chat Option */}
           <div className="group-action-zone">
              {trip.createdBy._id !== (user._id || user.id) && trip.createdBy !== (user._id || user.id) ? (
                 <button className="btn-danger-outline" onClick={leaveTrip}>
                    Leave Group
                 </button>
              ) : (
                 <p className="info-text">As the host, you cannot leave the trip. You must delete it from your Dashboard.</p>
              )}
           </div>
           </>
           )}

           {activeTab === 'expenses' && (
             <div className="expenses-ledger">
                <form onSubmit={handleAddExpense} style={{display: 'flex', gap:'0.5rem', marginBottom: '1.5rem'}}>
                  <input 
                    type="text" 
                    placeholder="E.g., Dinner, Taxi" 
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm({...expenseForm, title: e.target.value})}
                    style={{flex: 2, padding: '0.75rem', borderRadius: '8px', background:'var(--lp-bg)', border:'1px solid var(--lp-border)', color:'white'}}
                  />
                  <input 
                    type="number" 
                    placeholder="Amt (₹)" 
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})}
                    style={{flex: 1, padding: '0.75rem', borderRadius: '8px', background:'var(--lp-bg)', border:'1px solid var(--lp-border)', color:'white'}}
                  />
                  <button type="submit" className="dash-btn primary">Add</button>
                </form>

                <div className="expenses-list">
                   {expenses.length === 0 ? (
                     <p style={{color:'var(--lp-text-secondary)', textAlign:'center'}}>No expenses logged yet.</p>
                   ) : (
                     expenses.map(exp => (
                       <div key={exp._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--lp-bg)', borderRadius: '12px', marginBottom: '0.5rem', border: '1px solid var(--lp-border)'}}>
                         <div>
                           <h4 style={{margin:0, color:'white'}}>{exp.title}</h4>
                           <p style={{margin:0, fontSize:'0.85rem', color:'var(--lp-text-secondary)'}}>
                             Paid by {exp.paidBy?.username} {exp.settled && <span style={{color:'#10B981'}}>(Settled)</span>}
                           </p>
                         </div>
                         <div style={{textAlign: 'right'}}>
                           <p style={{margin:0, fontWeight:'bold', color:'white'}}>₹{exp.amount}</p>
                           {!exp.settled && (trip.createdBy._id === (user.id || user._id) || exp.paidBy._id === (user.id || user._id)) && (
                             <button onClick={() => handleSettleExpense(exp._id)} style={{background:'none', border:'none', color:'#3B82F6', cursor:'pointer', fontSize:'0.85rem', marginTop:'0.25rem'}}>Mark Settled</button>
                           )}
                         </div>
                       </div>
                     ))
                   )}
                </div>
             </div>
           )}

           {activeTab === 'itinerary' && (
             <div className="itinerary-section">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                  <h3 style={{margin:0, color: 'white'}}>Trip Itinerary</h3>
                  {(!trip.itinerary || trip.itinerary.length === 0) && (trip.createdBy._id === (user.id || user._id) || trip.createdBy === (user.id || user._id)) && (
                    <button 
                      onClick={handleGenerateItinerary} 
                      className="primary-gradient dash-btn" 
                      disabled={isGenerating}
                      style={{padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem'}}
                    >
                      <span className="material-symbols-outlined">auto_awesome</span>
                      {isGenerating ? 'Generating...' : 'AI Generate'}
                    </button>
                  )}
                </div>

                {(!trip.itinerary || trip.itinerary.length === 0) ? (
                  <p style={{color:'var(--lp-text-secondary)', textAlign:'center', marginTop: '2rem'}}>No itinerary mapped out yet.</p>
                ) : (
                  <div className="timeline-container">
                     {trip.itinerary.map(day => (
                       <div key={day.day} style={{borderLeft: '2px solid var(--lp-primary)', paddingLeft: '1.5rem', position: 'relative', marginBottom: '1.5rem'}}>
                         <div style={{position: 'absolute', left: '-6px', top: '0', width:'10px', height:'10px', borderRadius:'50%', background:'var(--lp-primary)'}}></div>
                         <h4 style={{margin:'0 0 0.5rem 0', color: 'var(--lp-primary)'}}>Day {day.day}: {day.title}</h4>
                         <ul style={{margin:0, paddingLeft: '1rem', color: 'var(--lp-text-secondary)'}}>
                           {day.activities.map((act, idx) => (
                             <li key={idx} style={{marginBottom: '0.25rem'}}>{act}</li>
                           ))}
                         </ul>
                       </div>
                     ))}
                  </div>
                )}
             </div>
           )}

        </div>
      </div>
    </div>
  );
}
