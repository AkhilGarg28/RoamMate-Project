import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import './TravelDNAQuiz.css';

export default function TravelDNAQuiz() {
  const { user, setUser } = useUser();
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // If the user already has a travel DNA and we don't have a local session result,
    // prevent them from retaking the quiz and redirect.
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
        'http://localhost:5000/api/quiz',
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setQuestions(response.data.data);
      }
    } catch (error) {
      console.error('Fetch quiz error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, value) => {
    setAnswers({ ...answers, [questionId]: value });
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      alert('Please answer all questions');
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        'http://localhost:5000/api/quiz/submit',
        { answers },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setResult(response.data.data);
        // Sync local storage context so the modal disappears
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
      alert('Failed to submit quiz. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="quiz-loading">Loading quiz...</div>;
  }

  if (result) {
    return (
      <div className="quiz-result-page">
        <div className="result-header">
          <span className="material-symbols-outlined">psychology</span>
          <h1>Your Travel DNA</h1>
        </div>

        <div className="result-card">
          <div className="dna-type">
            <h2>{result.dnaType}</h2>
            <p>{result.description}</p>
          </div>

          <div className="result-section">
            <h3>Your Traits</h3>
            <div className="traits-list">
              {result.traits.map((trait, idx) => (
                <div key={idx} className="trait-badge">
                  <span className="material-symbols-outlined">check_circle</span>
                  {trait}
                </div>
              ))}
            </div>
          </div>

          <div className="result-section">
            <h3>Ideal Destinations</h3>
            <div className="destinations-list">
              {result.idealDestinations.map((dest, idx) => (
                <div key={idx} className="destination-item">
                  <span className="material-symbols-outlined">location_on</span>
                  {dest}
                </div>
              ))}
            </div>
          </div>

          <div className="result-section">
            <h3>Travel Tips for You</h3>
            <ul className="tips-list">
              {result.travelTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => window.location.href = '/dashboard'}
            className="btn-done"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="quiz-page">
      <div className="quiz-header">
        <h1>Discover Your Travel DNA</h1>
        <p>Answer these questions to find your unique travel personality</p>
      </div>

      <div className="quiz-progress">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="progress-text">
          Question {currentQuestion + 1} of {questions.length}
        </span>
      </div>

      <div className="quiz-card">
        <h2>{question.question}</h2>

        <div className="options-list">
          {question.options.map((option) => (
            <button
              key={option.value}
              className={`option-btn ${answers[question.id] === option.value ? 'selected' : ''}`}
              onClick={() => handleAnswer(question.id, option.value)}
            >
              <span className="option-radio">
                {answers[question.id] === option.value && (
                  <span className="material-symbols-outlined">check</span>
                )}
              </span>
              <span className="option-label">{option.label}</span>
            </button>
          ))}
        </div>

        <div className="quiz-actions">
          <button
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="btn-secondary"
          >
            Previous
          </button>

          {currentQuestion === questions.length - 1 ? (
            <button
              onClick={handleSubmit}
              disabled={!answers[question.id] || submitting}
              className="btn-primary"
            >
              {submitting ? 'Analyzing...' : 'Get My Travel DNA'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!answers[question.id]}
              className="btn-primary"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
