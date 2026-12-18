import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import gsap from 'gsap';
import toast, { Toaster } from 'react-hot-toast';
import { API_BASE_URL } from '../services/apiBase';
import './TravelDNAQuiz.css';

// Icon mapper for all 32 options to show visual indicators on quiz cards
const getOptionIcon = (val) => {
  const iconMap = {
    // Accommodation
    luxury: 'hotel',
    boutique: 'domain',
    budget: 'backpack',
    local: 'home',
    // Planning
    detailed: 'calendar_month',
    flexible: 'explore',
    spontaneous: 'bolt',
    guided: 'map',
    // Activities
    adventure: 'directions_run',
    cultural: 'museum',
    food: 'restaurant',
    relaxation: 'spa',
    // Travel mode
    solo: 'person',
    couple: 'favorite',
    friends: 'groups',
    family: 'family_restroom',
    // Duration
    weekend: 'weekend',
    week: 'date_range',
    extended: 'calendar_today',
    longterm: 'flight_takeoff',
    // Destinations
    urban: 'apartment',
    nature: 'forest',
    beach: 'beach_access',
    offbeat: 'terrain',
    // Budget
    comfort: 'credit_card',
    moderate: 'account_balance_wallet',
    // Pace
    fast: 'speed',
    moderate_pace: 'insights',
    slow: 'directions_walk',
    relaxed: 'self_improvement'
  };
  return iconMap[val] || 'travel_explore';
};

export default function TravelDNAQuiz() {
  const { user, setUser } = useUser();
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  
  const cardRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    // If user already has a quiz completed and no local session result, redirect
    if (user && user.travelDNA && !result) {
      navigate('/dashboard');
    }
  }, [user, result, navigate]);

  useEffect(() => {
    fetchQuiz();
  }, []);

  const fetchQuiz = async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `${API_BASE_URL}/quiz`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setQuestions(response.data.data);
      }
    } catch (error) {
      console.error('Fetch quiz error:', error);
      toast.error('Failed to load quiz questions.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, value) => {
    setAnswers({ ...answers, [questionId]: value });
    // Auto-advance slightly delayed for premium micro-experience
    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        handleNext();
      }
    }, 350);
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      if (cardRef.current) {
        gsap.killTweensOf(cardRef.current);
        gsap.to(cardRef.current, {
          x: -50,
          opacity: 0,
          duration: 0.2,
          onComplete: () => {
            setCurrentQuestion(prev => Math.min(prev + 1, questions.length - 1));
            if (cardRef.current) {
              gsap.fromTo(cardRef.current,
                { x: 50, opacity: 0 },
                { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' }
              );
            }
          }
        });
      } else {
        setCurrentQuestion(prev => Math.min(prev + 1, questions.length - 1));
      }
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      if (cardRef.current) {
        gsap.killTweensOf(cardRef.current);
        gsap.to(cardRef.current, {
          x: 50,
          opacity: 0,
          duration: 0.2,
          onComplete: () => {
            setCurrentQuestion(prev => Math.max(prev - 1, 0));
            if (cardRef.current) {
              gsap.fromTo(cardRef.current,
                { x: -50, opacity: 0 },
                { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' }
              );
            }
          }
        });
      } else {
        setCurrentQuestion(prev => Math.max(prev - 1, 0));
      }
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error('Please answer all questions before submitting.');
      return;
    }

    setSubmitting(true);
    toast.loading('Analyzing your travel profile...', { id: 'dna-loading' });

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/quiz/submit`,
        { answers },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.dismiss('dna-loading');
        toast.success('Your Travel DNA is ready!');
        setResult(response.data.data);
        
        if (user) {
          setUser({
            ...user,
            travelDNA: response.data.data.dnaType,
            interests: response.data.data.traits
          });
        }
      }
    } catch (error) {
      console.error('Submit quiz error:', error);
      toast.dismiss('dna-loading');
      toast.error('Failed to analyze Travel DNA. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="quiz-loading-container">
        <div className="dna-loader"></div>
        <p>Loading Quiz Questions...</p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="quiz-result-page">
        <div className="result-header">
          <span className="material-symbols-outlined dna-icon-pulse">psychology</span>
          <h1>Your Travel DNA Profile</h1>
          <p>We analyzed your choices. Here is your matching travel persona.</p>
        </div>

        <div className="result-card glass-panel">
          <div className="dna-type-banner">
            <h2>{result.dnaType}</h2>
            <p>{result.description}</p>
          </div>

          <div className="result-sections-grid">
            <div className="result-section">
              <h3>Traits & Styles</h3>
              <div className="traits-grid">
                {result.traits.map((trait, idx) => (
                  <div key={idx} className="trait-badge-pill">
                    <span className="material-symbols-outlined">verified</span>
                    <span>{trait}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="result-section">
              <h3>Ideal Matches</h3>
              <div className="destinations-grid-list">
                {result.idealDestinations.map((dest, idx) => (
                  <div key={idx} className="destination-badge-item">
                    <span className="material-symbols-outlined">pin_drop</span>
                    <span>{dest}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="result-section tips-full-width">
            <h3>Custom Recommendations</h3>
            <ul className="personalized-tips-list">
              {result.travelTips.map((tip, idx) => (
                <li key={idx}>
                  <span className="material-symbols-outlined">lightbulb</span>
                  <p>{tip}</p>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => navigate('/')}
            className="btn-done-submit"
          >
            <span>Proceed to Explore Trips</span>
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="quiz-page-container">
      <Toaster position="top-center" />
      <div className="quiz-header-banner">
        <span className="quiz-small-tag">Travel Matching Onboarding</span>
        <h1>Discover Your Travel DNA</h1>
        <p>Answer these 8 questions to configure your personalized trip suggestions feed.</p>
      </div>

      <div className="quiz-progress-section">
        <div className="quiz-progress-bar-track">
          <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-progress-details">
          <span>Question {currentQuestion + 1} of {questions.length}</span>
          <span>{Math.round(progress)}% Completed</span>
        </div>
      </div>

      <div className="quiz-card-wrapper" ref={cardRef}>
        <h2 className="quiz-question-title">{question.question}</h2>

        <div className="options-grid-layout">
          {question.options.map((option) => {
            const isSelected = answers[question.id] === option.value;
            return (
              <div
                key={option.value}
                className={`option-grid-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => handleAnswer(question.id, option.value)}
              >
                <div className="option-card-icon-box">
                  <span className="material-symbols-outlined">
                    {getOptionIcon(option.value)}
                  </span>
                </div>
                <div className="option-card-content">
                  <span className="option-card-label">{option.label}</span>
                </div>
                <div className="option-card-indicator">
                  <div className="indicator-dot"></div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="quiz-actions-navigation">
          <button
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="quiz-nav-btn quiz-btn-back"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span>Back</span>
          </button>

          {currentQuestion === questions.length - 1 ? (
            <button
              onClick={handleSubmit}
              disabled={Object.keys(answers).length < questions.length || submitting}
              className="quiz-nav-btn quiz-btn-submit"
            >
              <span>{submitting ? 'Analyzing...' : 'Submit Profile'}</span>
              <span className="material-symbols-outlined">done_all</span>
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!answers[question.id]}
              className="quiz-nav-btn quiz-btn-next"
            >
              <span>Next</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
