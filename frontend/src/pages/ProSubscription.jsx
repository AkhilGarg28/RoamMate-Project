import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useUser } from '../context/UserContext';
import { API_BASE_URL } from '../services/apiBase';
import './ProSubscription.css';

export default function ProSubscription() {
  const { setUser } = useUser();
  const [plans, setPlans] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      
      const [plansRes, subRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/subscription/plans`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/subscription/my-subscription`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (plansRes.data.success) {
        setPlans(plansRes.data.data);
      }

      if (subRes.data.success) {
        setSubscription(subRes.data.data);
      }
    } catch (error) {
      console.error('Fetch data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubscribe = async (plan) => {
    setSelectedPlan(plan);
    setShowPayment(true);
  };

  const processPayment = async () => {
    // Simulate payment processing
    const transactionId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9);

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/subscription/subscribe`,
        {
          plan: selectedPlan,
          paymentMethod: 'card',
          transactionId
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setUser(prev => prev ? { ...prev, isPro: true } : prev);
        const localUser = JSON.parse(localStorage.getItem('roammate_user') || 'null');
        if (localUser) {
          localUser.isPro = true;
          localStorage.setItem('roammate_user', JSON.stringify(localUser));
        }
        toast.success('Subscription successful! Welcome to RoamMate Pro!');
        setShowPayment(false);
        fetchData();
      }
    } catch (error) {
      console.error('Subscribe error:', error);
      toast.error(error.response?.data?.error || 'Failed to process subscription');
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your Pro subscription?')) return;

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/subscription/cancel`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success(response.data.message);
        fetchData();
      }
    } catch (error) {
      console.error('Cancel error:', error);
      toast.error(error.response?.data?.error || 'Failed to cancel subscription');
    }
  };

  const handleReactivate = async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/subscription/reactivate`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success(response.data.message);
        fetchData();
      }
    } catch (error) {
      console.error('Reactivate error:', error);
      toast.error(error.response?.data?.error || 'Failed to reactivate subscription');
    }
  };

  if (loading) {
    return <div className="pro-loading">Loading...</div>;
  }

  const isPro = subscription && subscription.plan !== 'free' && subscription.status === 'active';

  return (
    <div className="pro-subscription-page">
      <div className="pro-header">
        <h1>RoamMate Pro</h1>
        <p>Unlock premium features and elevate your travel experience</p>
      </div>

      {isPro && (
        <div className="current-subscription">
          <div className="subscription-badge">
            <span className="material-symbols-outlined">workspace_premium</span>
            <div>
              <strong>You are a Pro Member!</strong>
              <p>
                {subscription.plan === 'pro_monthly' ? 'Monthly' : 'Yearly'} Plan
                {subscription.endDate && ` • Renews on ${new Date(subscription.endDate).toLocaleDateString()}`}
              </p>
            </div>
          </div>
          <div className="subscription-actions">
            {subscription.autoRenew ? (
              <button onClick={handleCancel} className="btn-cancel-sub">
                Cancel Subscription
              </button>
            ) : (
              <button onClick={handleReactivate} className="btn-reactivate">
                Reactivate Subscription
              </button>
            )}
          </div>
        </div>
      )}

      <div className="plans-grid">
        {plans && Object.entries(plans).map(([key, plan]) => (
          <div 
            key={key} 
            className={`plan-card ${key === 'pro_yearly' ? 'featured' : ''} ${isPro && subscription.plan === key ? 'current' : ''}`}
          >
            {key === 'pro_yearly' && <div className="best-value-badge">Best Value</div>}
            {isPro && subscription.plan === key && <div className="current-plan-badge">Current Plan</div>}

            <h3>{plan.name}</h3>
            <div className="plan-price">
              <span className="currency">{plan.currency === 'USD' ? '$' : '₹'}</span>
              <span className="amount">{plan.price}</span>
              {plan.interval && <span className="interval">/{plan.interval}</span>}
            </div>

            {plan.savings && (
              <div className="savings-badge">Save {plan.savings}</div>
            )}

            <ul className="features-list">
              {plan.features.map((feature, idx) => (
                <li key={idx}>
                  <span className="material-symbols-outlined">check_circle</span>
                  {feature}
                </li>
              ))}
            </ul>

            {key === 'free' ? (
              <button className="btn-plan" disabled>
                {isPro ? 'Upgrade Active' : 'Current Plan'}
              </button>
            ) : (
              <button
                onClick={() => handleSubscribe(key)}
                className="btn-plan btn-upgrade"
                disabled={isPro && subscription.plan === key}
              >
                {isPro && subscription.plan === key ? 'Active' : 'Upgrade Now'}
              </button>
            )}
          </div>
        ))}
      </div>

      {showPayment && (
        <div className="modal-backdrop" onClick={() => setShowPayment(false)}>
          <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Complete Payment</h2>
            <p>You are subscribing to {plans[selectedPlan]?.name}</p>
            <div className="payment-amount">
              {plans[selectedPlan]?.currency === 'USD' ? '$' : '₹'}
              {plans[selectedPlan]?.price}
            </div>

            <div className="payment-info">
              <p>This is a demo. In production, integrate with Stripe/Razorpay.</p>
            </div>

            <div className="modal-actions">
              <button onClick={() => setShowPayment(false)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={processPayment} className="btn-primary">
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
