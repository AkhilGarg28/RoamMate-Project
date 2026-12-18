const User = require('../models/User');
const { generateContent, cleanJsonResponse } = require('../config/gemini');
const { checkAchievements } = require('../utils/achievementHelper');

// Get quiz questions
exports.getQuiz = async (req, res) => {
  try {
    const questions = [
      {
        id: 1,
        question: 'What type of accommodation do you prefer?',
        options: [
          { value: 'luxury', label: 'Luxury hotels and resorts' },
          { value: 'boutique', label: 'Boutique hotels and unique stays' },
          { value: 'budget', label: 'Hostels and budget-friendly options' },
          { value: 'local', label: 'Local homestays and Airbnb' }
        ]
      },
      {
        id: 2,
        question: 'How do you like to plan your trips?',
        options: [
          { value: 'detailed', label: 'Detailed itinerary planned in advance' },
          { value: 'flexible', label: 'Rough plan with room for spontaneity' },
          { value: 'spontaneous', label: 'Completely spontaneous, go with the flow' },
          { value: 'guided', label: 'Prefer guided tours and packages' }
        ]
      },
      {
        id: 3,
        question: 'What activities excite you most?',
        options: [
          { value: 'adventure', label: 'Adventure sports and outdoor activities' },
          { value: 'cultural', label: 'Museums, historical sites, and culture' },
          { value: 'food', label: 'Food tours and culinary experiences' },
          { value: 'relaxation', label: 'Beach, spa, and relaxation' }
        ]
      },
      {
        id: 4,
        question: 'How do you prefer to travel?',
        options: [
          { value: 'solo', label: 'Solo travel for self-discovery' },
          { value: 'couple', label: 'With a partner or significant other' },
          { value: 'friends', label: 'With a group of friends' },
          { value: 'family', label: 'Family trips with loved ones' }
        ]
      },
      {
        id: 5,
        question: 'What is your ideal trip duration?',
        options: [
          { value: 'weekend', label: 'Weekend getaways (2-3 days)' },
          { value: 'week', label: 'One week trips' },
          { value: 'extended', label: 'Extended trips (2-4 weeks)' },
          { value: 'longterm', label: 'Long-term travel (months)' }
        ]
      },
      {
        id: 6,
        question: 'What type of destinations attract you?',
        options: [
          { value: 'urban', label: 'Big cities and urban exploration' },
          { value: 'nature', label: 'Mountains, forests, and nature' },
          { value: 'beach', label: 'Beaches and coastal areas' },
          { value: 'offbeat', label: 'Off-the-beaten-path and remote places' }
        ]
      },
      {
        id: 7,
        question: 'How important is budget to you?',
        options: [
          { value: 'luxury', label: 'Money is no object, I want the best' },
          { value: 'comfort', label: 'Willing to spend for comfort' },
          { value: 'moderate', label: 'Balance between cost and experience' },
          { value: 'budget', label: 'Budget-conscious, looking for deals' }
        ]
      },
      {
        id: 8,
        question: 'What pace do you prefer while traveling?',
        options: [
          { value: 'fast', label: 'Fast-paced, see as much as possible' },
          { value: 'moderate', label: 'Balanced mix of activities and rest' },
          { value: 'slow', label: 'Slow travel, immerse in local life' },
          { value: 'relaxed', label: 'Very relaxed, minimal planning' }
        ]
      }
    ];

    res.json({ success: true, data: questions });
  } catch (error) {
    console.error('Get Quiz Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch quiz'
    });
  }
};

function buildFallbackTravelDNA(answers) {
  const activity = answers['3'];
  const dest = answers['6'];
  const budget = answers['7'];
  const pace = answers['8'];

  let dnaType = 'Cultural Explorer';
  if (activity === 'adventure' || dest === 'nature') dnaType = 'Adventurer';
  else if (budget === 'luxury' || answers['1'] === 'luxury') dnaType = 'Luxury Seeker';
  else if (budget === 'budget') dnaType = 'Budget Backpacker';
  else if (activity === 'relaxation' || pace === 'relaxed') dnaType = 'Relaxation Seeker';
  else if (activity === 'food') dnaType = 'Foodie Traveler';
  else if (dest === 'urban') dnaType = 'Urban Explorer';

  return {
    dnaType,
    description: `You travel with a ${pace || 'balanced'} pace and gravitate toward ${dest || 'memorable'} landscapes and ${activity || 'authentic'} experiences. You connect best with companions who share your rhythm and curiosity.`,
    traits: [
      `${pace ? pace.charAt(0).toUpperCase() + pace.slice(1) : 'Balanced'} Paced`,
      `${activity ? activity.charAt(0).toUpperCase() + activity.slice(1) : 'Curious'} Driven`,
      `${budget ? budget.charAt(0).toUpperCase() + budget.slice(1) : 'Moderate'} Budget`,
      'Squad Friendly'
    ],
    idealDestinations: dest === 'nature'
      ? ['Manali, India', 'Reykjavik, Iceland', 'Queenstown, NZ']
      : dest === 'beach'
        ? ['Bali, Indonesia', 'Goa, India', 'Santorini, Greece']
        : ['Tokyo, Japan', 'Paris, France', 'Jaipur, India'],
    travelTips: [
      'Align daily wake-up times and pace with your trip crew before booking.',
      'Use shared expense tracking early so group costs stay transparent.',
      'Leave at least one unscheduled half-day for spontaneous local discoveries.'
    ]
  };
}

// Submit quiz and get Travel DNA
exports.submitQuiz = async (req, res) => {
  try {
    const { answers } = req.body;
    const userId = req.user.id || req.user._id;

    if (!answers || Object.keys(answers).length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Please answer all questions'
      });
    }

    // Build Gemini prompt
    const prompt = `You are a travel personality analyzer. Based on the following quiz answers, determine the user's Travel DNA personality type.

Quiz Answers:
1. Accommodation preference: ${answers['1']}
2. Planning style: ${answers['2']}
3. Activity preference: ${answers['3']}
4. Travel companion: ${answers['4']}
5. Trip duration: ${answers['5']}
6. Destination type: ${answers['6']}
7. Budget importance: ${answers['7']}
8. Travel pace: ${answers['8']}

Analyze these answers and create a unique Travel DNA profile. Return ONLY valid JSON in this EXACT format:
{
  "dnaType": "One of: Adventurer, Cultural Explorer, Luxury Seeker, Budget Backpacker, Nature Lover, Urban Explorer, Foodie Traveler, Relaxation Seeker",
  "description": "2-3 sentence description of this travel personality",
  "traits": ["trait1", "trait2", "trait3", "trait4"],
  "idealDestinations": ["destination1", "destination2", "destination3"],
  "travelTips": ["tip1", "tip2", "tip3"]
}

Return ONLY the JSON, no markdown formatting.`;

    let travelDNA;
    try {
      const response = await generateContent(prompt);
      const cleanedResponse = cleanJsonResponse(response);
      travelDNA = JSON.parse(cleanedResponse);
    } catch (aiError) {
      console.warn('Quiz AI fallback triggered:', aiError.message);
      travelDNA = buildFallbackTravelDNA(answers);
    }

    // Update user's Travel DNA
    await User.findByIdAndUpdate(userId, {
      travelDNA: travelDNA.dnaType,
      interests: travelDNA.traits
    });

    // Award achievement
    await checkAchievements(userId, 'quiz_completed');

    res.json({ success: true, data: travelDNA });
  } catch (error) {
    console.error('Submit Quiz Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process quiz results'
    });
  }
};

module.exports = exports;
