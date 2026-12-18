import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import TopNavBar from '../components/layout/TopNavBar';
import { toast } from 'react-hot-toast';
import ReviewModal from '../components/modals/ReviewModal';
import { API_BASE_URL } from '../services/apiBase';
import './Dashboard.css';

const API_DASHBOARD = `${API_BASE_URL}/trips/dashboard/me`;
const API_TRIPS = `${API_BASE_URL}/trips`;

export default function Dashboard({ user, onLogout, initialTab = 'hosted' }) {
  const [data, setData] = useState({ hosted: [], pendingSent: [], joined: [], incomingRequests: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  const [selectedReviewTrip, setSelectedReviewTrip] = useState(null);
  const navigate = useNavigate();

  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  // Expense split states
  const [expenses, setExpenses] = useState([]);
  const [expenseTripId, setExpenseTripId] = useState('');
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [newExpense, setNewExpense] = useState({
    title: '',
    amount: '',
    currency: 'INR',
    paidBy: '',
    splitAmong: []
  });

  const getTripMembers = (trip) => {
    if (!trip) return [];
    const host = typeof trip.createdBy === 'object' && trip.createdBy 
      ? trip.createdBy 
      : { _id: trip.createdBy, username: 'Host' };
    const members = trip.acceptedMembers || [];
    const allMembers = [host, ...members];
    const uniqueMembers = [];
    const seenIds = new Set();
    allMembers.forEach(m => {
      if (m && m._id && !seenIds.has(m._id)) {
        seenIds.add(m._id);
        uniqueMembers.push(m);
      }
    });
    return uniqueMembers;
  };

  const calculateBalances = (members, expensesList) => {
    if (!members || !members.length) return { balances: {}, settlements: [], memberMap: {} };

    const balancesMap = {};
    const memberMap = {};

    members.forEach(m => {
      if (m && m._id) {
        balancesMap[m._id] = 0;
        memberMap[m._id] = m;
      }
    });

    expensesList.forEach(exp => {
      if (exp.settled) return;

      const payerId = typeof exp.paidBy === 'object' && exp.paidBy ? exp.paidBy._id : exp.paidBy;
      const amount = Number(exp.amount) || 0;
      
      const splitIds = (exp.splitAmong || []).map(u => typeof u === 'object' && u ? u._id : u);
      if (!splitIds.length) return;

      const share = amount / splitIds.length;

      if (payerId && balancesMap[payerId] !== undefined) {
        balancesMap[payerId] += amount;
      }

      splitIds.forEach(id => {
        if (id && balancesMap[id] !== undefined) {
          balancesMap[id] -= share;
        }
      });
    });

    const debtors = [];
    const creditors = [];

    Object.entries(balancesMap).forEach(([userId, bal]) => {
      if (bal < -0.01) {
        debtors.push({ userId, amount: -bal });
      } else if (bal > 0.01) {
        creditors.push({ userId, amount: bal });
      }
    });

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const settlements = [];
    let i = 0, j = 0;
    
    const debtorsCopy = debtors.map(d => ({ ...d }));
    const creditorsCopy = creditors.map(c => ({ ...c }));

    while (i < debtorsCopy.length && j < creditorsCopy.length) {
      const debtor = debtorsCopy[i];
      const creditor = creditorsCopy[j];
      const minAmount = Math.min(debtor.amount, creditor.amount);

      if (minAmount > 0.01) {
        settlements.push({
          from: memberMap[debtor.userId] || { username: 'Unknown User', _id: debtor.userId },
          to: memberMap[creditor.userId] || { username: 'Unknown User', _id: creditor.userId },
          amount: Number(minAmount.toFixed(2))
        });
      }

      debtor.amount -= minAmount;
      creditor.amount -= minAmount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    return { 
      balances: balancesMap, 
      settlements,
      memberMap
    };
  };

  const fetchExpenses = useCallback(async (tripId) => {
    if (!tripId) return;
    try {
      setExpenseLoading(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(`${API_TRIPS}/${tripId}/expenses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load expenses.');
    } finally {
      setExpenseLoading(false);
    }
  }, []);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount || !expenseTripId) {
      toast.error("Please fill in the title and amount.");
      return;
    }
    try {
      const token = localStorage.getItem('roammate_token');
      const trip = [...data.hosted, ...data.joined].find(t => t._id === expenseTripId);
      const members = getTripMembers(trip);
      const splitAmong = newExpense.splitAmong.length > 0 
        ? newExpense.splitAmong 
        : members.map(m => m._id);

      await axios.post(`${API_TRIPS}/${expenseTripId}/expenses`, {
        title: newExpense.title,
        amount: Number(newExpense.amount),
        currency: newExpense.currency,
        paidBy: newExpense.paidBy || user?.id || user?._id,
        splitAmong
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Expense added!");
      setIsAddingExpense(false);
      setNewExpense({
        title: '',
        amount: '',
        currency: 'INR',
        paidBy: '',
        splitAmong: []
      });
      fetchExpenses(expenseTripId);
    } catch (err) {
      console.error(err);
      toast.error("Failed to add expense.");
    }
  };

  const handleSettleExpense = async (expenseId) => {
    if (!window.confirm("Mark this expense as settled?")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.put(`${API_TRIPS}/${expenseTripId}/expenses/${expenseId}/settle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Expense settled!");
      fetchExpenses(expenseTripId);
    } catch (err) {
      console.error(err);
      toast.error("Failed to settle expense.");
    }
  };

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(API_DASHBOARD, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const payload = res.data && !Array.isArray(res.data) ? res.data : {};
      setData({
        hosted: Array.isArray(payload.hosted) ? payload.hosted : [],
        pendingSent: Array.isArray(payload.pendingSent) ? payload.pendingSent : [],
        joined: Array.isArray(payload.joined) ? payload.joined : [],
        incomingRequests: Array.isArray(payload.incomingRequests) ? payload.incomingRequests : []
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (expenseTripId) {
      fetchExpenses(expenseTripId);
    }
  }, [expenseTripId, fetchExpenses]);

  const allActiveTrips = useMemo(() => [...(data.hosted || []), ...(data.joined || [])], [data.hosted, data.joined]);
  useEffect(() => {
    if (activeTab === 'expenses' && allActiveTrips.length > 0 && !expenseTripId) {
      setExpenseTripId(allActiveTrips[0]._id);
    }
  }, [activeTab, allActiveTrips, expenseTripId]);

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Delete this trip permanently? All messages and requests will be erased.")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.delete(`${API_TRIPS}/${tripId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Trip deleted.");
      fetchDashboard();
    } catch {
      toast.error("Failed to delete trip.");
    }
  };

  const handleRequest = async (tripId, requesterId, action) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_TRIPS}/${tripId}/respond`, {
        requesterId, action
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Request ${action}ed`);
      fetchDashboard();
    } catch {
      toast.error(`Failed to ${action} request.`);
    }
  };

  const handleKeepChatting = async (tripId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/messages/prejoin`,
        { tripId },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      navigate('/messages');
    } catch {
      toast.error('Failed to start chat.');
    }
  };

  const stats = [
    { label: 'Hosted Trips', value: data.hosted.length, icon: 'flight_takeoff', color: '#10B981' },
    { label: 'Pending Requests Sent', value: data.pendingSent.length, icon: 'hourglass_empty', color: '#F59E0B' },
    { label: 'Joined Active', value: data.joined.length, icon: 'groups', color: '#3B82F6' },
    { label: 'Action Required', value: data.incomingRequests.length, icon: 'notifications_active', color: '#EF4444' }
  ];

  return (
    <div className="dashboard-layout">
      <TopNavBar user={user} onLogout={onLogout} />
      <main className="dashboard-main max-w-7xl mx-auto">
        <header className="dashboard-header">
          <h1>My Trips <span>Dashboard</span></h1>
          <p>Manage your hosted adventures, group chats, and joining statuses all in one place.</p>
        </header>

        <section className="stats-grid">
          {stats.map(s => (
            <div key={s.label} className="stat-card glass-panel" style={{ borderTop: `4px solid ${s.color}` }}>
               <span className="material-symbols-outlined stat-icon" style={{ color: s.color }}>{s.icon}</span>
               <div className="stat-info">
                 <h3>{s.value}</h3>
                 <p>{s.label}</p>
               </div>
            </div>
          ))}
        </section>

        <section className="dashboard-content-box glass-panel">
          <nav className="dashboard-tabs">
            {[
              { id: 'hosted', label: 'Hosted' },
              { id: 'incoming', label: 'Incoming Requests' },
              { id: 'sent', label: 'Sent Requests' },
              { id: 'joined', label: 'Joined Trips' },
              { id: 'expenses', label: 'Expense Splits' },
              { id: 'analytics', label: 'Analytics' }
            ].map(tab => (
              <button 
                key={tab.id} 
                className={`dash-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="tab-pane">
            {loading ? (
              <p className="loading-state">Syncing Dashboard...</p>
            ) : (
              <>
                {/* HOSTED TRIPS */}
                {activeTab === 'hosted' && (
                  <div className="card-list">
                    {data.hosted.length === 0 && <p className="empty">You aren't hosting any trips yet.</p>}
                    {data.hosted.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">location_on</span> {trip.locationName}</p>
                            <p><span className="material-symbols-outlined">calendar_today</span> {new Date(trip.date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="trip-actions">
                          <button className="dash-btn primary" onClick={() => navigate(`/itinerary/${trip._id}`)}>Itinerary</button>
                          <button className="dash-btn danger" onClick={() => handleDeleteTrip(trip._id)}>Delete Trip</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* INCOMING REQUESTS */}
                {activeTab === 'incoming' && (
                  <div className="card-list">
                    {data.incomingRequests.length === 0 && <p className="empty">No pending join requests from other travelers.</p>}
                    {data.incomingRequests.map((req, idx) => (
                      <div key={idx} className="dash-req-card">
                        <img src={req.requester?.profilePhoto || `https://ui-avatars.com/api/?name=${req.requester?.username || 'U'}`} alt="avatar" />
                        <div className="req-body">
                          <h4>{req.requester?.username || 'Unknown'} <span style={{fontWeight:'normal', color:'#94A3B8'}}>requested to join</span> {req.tripName}</h4>
                          <p className="req-msg">"{req.message}"</p>
                        </div>
                        <div className="req-btns">
                          <button className="dash-btn accept" onClick={() => handleRequest(req.tripId, req.requester?._id, 'accept')}>Accept</button>
                          <button className="dash-btn reject" onClick={() => handleRequest(req.tripId, req.requester?._id, 'reject')}>Reject</button>
                          <button className="dash-btn primary" onClick={() => handleKeepChatting(req.tripId)}>Chat</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* SENT REQUESTS */}
                {activeTab === 'sent' && (
                  <div className="card-list">
                    {data.pendingSent.length === 0 && <p className="empty">You have no pending outgoing requests.</p>}
                    {data.pendingSent.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">location_on</span> {trip.locationName}</p>
                            <p className="status-badge pending">Status: Pending Approval</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* JOINED TRIPS */}
                {activeTab === 'joined' && (
                  <div className="card-list">
                    {data.joined.length === 0 && <p className="empty">You aren't participating in any active groups yet.</p>}
                    {data.joined.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">group</span> {trip.acceptedMembers?.length + 1} Members</p>
                            <p className="status-badge accepted">Status: Active Member</p>
                          </div>
                        </div>
                        <div className="trip-actions">
                          {trip.status === 'completed' && (
                            <button className="dash-btn accept" onClick={() => setSelectedReviewTrip(trip)}>Leave a Review</button>
                          )}
                          <button className="dash-btn primary" onClick={() => navigate(`/itinerary/${trip._id}`)}>Itinerary</button>
                          <button className="dash-btn primary" onClick={() => navigate('/messages')}>Go to Chat</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* EXPENSE SPLITS (SPLITWISE-STYLE) */}
                {activeTab === 'expenses' && (() => {
                  const activeTrip = allActiveTrips.find(t => t._id === expenseTripId);
                  const activeTripMembers = getTripMembers(activeTrip);
                  const { balances: tripBalances, settlements } = calculateBalances(activeTripMembers, expenses);
                  const currentUserBalance = tripBalances[user.id || user._id] || 0;

                  return (
                    <div className="expense-section">
                      <div className="expense-trip-selector">
                        <label htmlFor="tripSelect">Select Trip: </label>
                        <select 
                          id="tripSelect"
                          value={expenseTripId} 
                          onChange={(e) => {
                            setExpenseTripId(e.target.value);
                            setIsAddingExpense(false);
                          }}
                          className="premium-select"
                        >
                          {allActiveTrips.map(t => (
                            <option key={t._id} value={t._id}>{t.title || t.locationName}</option>
                          ))}
                        </select>
                      </div>

                      {allActiveTrips.length === 0 ? (
                        <p className="empty">You must be hosting or joined in a trip to split expenses.</p>
                      ) : !activeTrip ? (
                        <p className="empty">Select a trip to load splits.</p>
                      ) : (
                        <div className="expense-layout-grid">
                          {/* OVERVIEW PANEL */}
                          <div className="expense-overview glass-panel">
                            <div className="overview-header">
                              <div>
                                <h3>Expense Overview</h3>
                                <p className="trip-subtitle">{activeTrip.title || activeTrip.locationName}</p>
                              </div>
                              <button 
                                className="dash-btn primary small-btn"
                                onClick={() => {
                                  setNewExpense({
                                    title: '',
                                    amount: '',
                                    currency: 'INR',
                                    paidBy: user.id || user._id,
                                    splitAmong: activeTripMembers.map(m => m._id)
                                  });
                                  setIsAddingExpense(true);
                                }}
                              >
                                <span className="material-symbols-outlined">add</span> Add Bill
                              </button>
                            </div>

                            <div className="user-balance-summary">
                              <p>Your Net Balance</p>
                              <h2 className={`balance-val ${currentUserBalance > 0.01 ? 'positive' : currentUserBalance < -0.01 ? 'negative' : ''}`}>
                                {currentUserBalance > 0.01 ? '+' : ''}{currentUserBalance.toFixed(2)} INR
                              </h2>
                            </div>

                            <div className="balance-breakdown">
                              <h4>Balances Sheet</h4>
                              {activeTripMembers.map(m => {
                                const bal = tripBalances[m._id] || 0;
                                return (
                                  <div key={m._id} className="member-bal-row">
                                    <div className="member-info">
                                      <img src={m.profilePhoto || `https://ui-avatars.com/api/?name=${m.username || 'U'}`} alt="avatar" />
                                      <span>{m.username} {m._id === (user.id || user._id) ? '(You)' : ''}</span>
                                    </div>
                                    <span className={`bal-badge ${bal > 0.01 ? 'positive' : bal < -0.01 ? 'negative' : 'neutral'}`}>
                                      {bal > 0.01 ? `gets back` : bal < -0.01 ? `owes` : `settled`} {bal !== 0 ? `${Math.abs(bal).toFixed(2)} INR` : ''}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="settlements-report">
                              <h4>Suggested Settlements</h4>
                              {settlements.length === 0 ? (
                                <p className="settled-clean"><span className="material-symbols-outlined">check_circle</span> Everyone is settled up!</p>
                              ) : (
                                <div className="settlements-list">
                                  {settlements.map((s, idx) => (
                                    <div key={idx} className="settlement-row">
                                      <span className="debtor">{s.from.username}</span>
                                      <span className="arrow-text">pays</span>
                                      <span className="creditor">{s.to.username}</span>
                                      <span className="settle-amt">{s.amount} INR</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* EXPENSE LOGS */}
                          <div className="expense-logs glass-panel">
                            <h3>Expenses Feed</h3>
                            {expenseLoading ? (
                              <p className="loading-state">Fetching bills...</p>
                            ) : expenses.length === 0 ? (
                              <p className="empty">No expenses recorded for this trip yet.</p>
                            ) : (
                              <div className="expenses-scroll-list">
                                {expenses.map(exp => {
                                  const payer = typeof exp.paidBy === 'object' && exp.paidBy ? exp.paidBy : { username: 'Unknown' };
                                  return (
                                    <div key={exp._id} className={`expense-card-item ${exp.settled ? 'settled-card' : ''}`}>
                                      <div className="exp-left">
                                        <div className="exp-icon-box">
                                          <span className="material-symbols-outlined">receipt_long</span>
                                        </div>
                                        <div>
                                          <h4>{exp.title}</h4>
                                          <p className="exp-meta">
                                            Paid by <strong>{payer.username}</strong> • Split among {exp.splitAmong?.length || 0} members
                                          </p>
                                          <p className="exp-date">{new Date(exp.createdAt).toLocaleDateString()}</p>
                                        </div>
                                      </div>
                                      <div className="exp-right">
                                        <div className="exp-amount-block">
                                          <h4 className="exp-amount">{exp.amount} {exp.currency}</h4>
                                          {exp.settled ? (
                                            <span className="settled-tag">Settled</span>
                                          ) : (
                                            <button 
                                              className="settle-action-btn"
                                              onClick={() => handleSettleExpense(exp._id)}
                                            >
                                              Settle
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* ADD EXPENSE MODAL */}
                      {isAddingExpense && (
                        <div className="add-expense-modal-overlay">
                          <div className="add-expense-modal-content glass-panel">
                            <h3>Add Trip Expense</h3>
                            <form onSubmit={handleAddExpense} className="premium-form">
                              <div className="form-group">
                                <label>Description / Title</label>
                                <input 
                                  type="text" 
                                  placeholder="e.g. Dinner, Fuel, Hotel"
                                  value={newExpense.title}
                                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                                  required
                                />
                              </div>

                              <div className="form-row">
                                <div className="form-group flex-1">
                                  <label>Amount</label>
                                  <input 
                                    type="number" 
                                    step="0.01"
                                    placeholder="0.00"
                                    value={newExpense.amount}
                                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                                    required
                                  />
                                </div>
                                <div className="form-group flex-1">
                                  <label>Currency</label>
                                  <select
                                    value={newExpense.currency}
                                    onChange={(e) => setNewExpense({ ...newExpense, currency: e.target.value })}
                                    className="premium-select"
                                  >
                                    <option value="INR">INR (₹)</option>
                                    <option value="USD">USD ($)</option>
                                    <option value="EUR">EUR (€)</option>
                                    <option value="GBP">GBP (£)</option>
                                  </select>
                                </div>
                              </div>

                              <div className="form-group">
                                <label>Paid By</label>
                                <select
                                  value={newExpense.paidBy}
                                  onChange={(e) => setNewExpense({ ...newExpense, paidBy: e.target.value })}
                                  className="premium-select"
                                >
                                  {activeTripMembers.map(m => (
                                    <option key={m._id} value={m._id}>
                                      {m.username} {m._id === (user.id || user._id) ? '(You)' : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="form-group">
                                <label>Split Among</label>
                                <div className="split-checkboxes-container">
                                  {activeTripMembers.map(m => {
                                    const isChecked = newExpense.splitAmong.includes(m._id);
                                    return (
                                      <label key={m._id} className="split-check-row">
                                        <input 
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={(e) => {
                                            let updated = [...newExpense.splitAmong];
                                            if (e.target.checked) {
                                              updated.push(m._id);
                                            } else {
                                              updated = updated.filter(id => id !== m._id);
                                            }
                                            setNewExpense({ ...newExpense, splitAmong: updated });
                                          }}
                                        />
                                        <span>{m.username} {m._id === (user.id || user._id) ? '(You)' : ''}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="modal-buttons">
                                <button type="button" className="dash-btn reject" onClick={() => setIsAddingExpense(false)}>Cancel</button>
                                <button type="submit" className="dash-btn primary">Save Expense</button>
                              </div>
                            </form>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </>
            )}

            {/* TRAVEL ANALYTICS OVERVIEW */}
            {activeTab === 'analytics' && (() => {
              const completedCount = allActiveTrips.filter(t => t.status === 'completed').length;
              const plannedBudgetTotal = allActiveTrips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);
              const totalCompanions = allActiveTrips.reduce((sum, t) => sum + (t.acceptedMembers?.length || 0), 0);
              const topDestinations = [...new Set(allActiveTrips.map(t => t.locationName).filter(Boolean))].slice(0, 5);

              return (
                <div className="analytics-overview" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                    <div className="dash-trip-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
                      <span style={{ color: 'var(--lp-text-secondary)', fontSize: '0.85rem' }}>Active + Past Trips</span>
                      <h3 style={{ margin: 0, fontSize: '1.75rem', color: 'var(--lp-text)' }}>{allActiveTrips.length}</h3>
                    </div>
                    <div className="dash-trip-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
                      <span style={{ color: 'var(--lp-text-secondary)', fontSize: '0.85rem' }}>Completed Journeys</span>
                      <h3 style={{ margin: 0, fontSize: '1.75rem', color: '#10B981' }}>{completedCount}</h3>
                    </div>
                    <div className="dash-trip-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
                      <span style={{ color: 'var(--lp-text-secondary)', fontSize: '0.85rem' }}>Companion Connections</span>
                      <h3 style={{ margin: 0, fontSize: '1.75rem', color: '#3B82F6' }}>{totalCompanions}</h3>
                    </div>
                    <div className="dash-trip-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
                      <span style={{ color: 'var(--lp-text-secondary)', fontSize: '0.85rem' }}>Tracked Budgets</span>
                      <h3 style={{ margin: 0, fontSize: '1.75rem', color: '#F59E0B' }}>₹{plannedBudgetTotal.toLocaleString('en-IN')}</h3>
                    </div>
                  </div>

                  <div className="dash-trip-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--lp-text)' }}>Your Travel Footprint</h4>
                    {topDestinations.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {topDestinations.map(dest => (
                          <span key={dest} style={{ padding: '0.35rem 0.75rem', borderRadius: '999px', background: 'var(--lp-primary-dim)', color: 'var(--lp-primary)', fontWeight: 600, fontSize: '0.85rem' }}>
                            {dest}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p style={{ margin: 0, color: 'var(--lp-text-secondary)' }}>Create or join a trip to unlock destination analytics.</p>
                    )}
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                      <button className="dash-btn primary" onClick={() => navigate('/passport')}>Open Travel Passport</button>
                      <button className="dash-btn reject" onClick={() => navigate('/create-trip')}>Plan New Trip</button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      </main>

      {selectedReviewTrip && (
        <ReviewModal
          trip={selectedReviewTrip}
          targetUser={selectedReviewTrip.createdBy}
          onClose={() => setSelectedReviewTrip(null)}
        />
      )}
    </div>
  );
}
