const { generateContent, cleanJsonResponse, isQuotaError } = require('../config/gemini');
const Trip = require('../models/Trip');
const User = require('../models/User');
const Itinerary = require('../models/Itinerary');
const AITripCache = require('../models/AITripCache');
const safeParseAIResponse = require('../utils/safeParseAIResponse');
const { normalizeTripPlan } = require('../utils/safeParseAIResponse');
const getFallbackPlan = require('../utils/prebuiltTrips');

const getUserId = (req) => req.user?.id || req.user?._id;

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toArray = (value) => Array.isArray(value) ? value : [];

const buildItineraryItems = (tripPlan, userId) => (
  toArray(tripPlan?.itinerary).flatMap(day => (
    toArray(day.activities).map((activity, index) => ({
      day: toNumber(day.day, 1),
      time: String(activity.time || (index === 0 ? 'Morning' : index === 1 ? 'Afternoon' : 'Evening')),
      activity: String(activity.activity || 'Explore a local highlight').slice(0, 200),
      location: String(activity.location || '').slice(0, 100),
      cost: toNumber(activity.cost, 0),
      notes: String(activity.tip || activity.notes || '').slice(0, 300),
      addedBy: userId
    }))
  ))
);

const buildHeuristicMatches = (user, trips) => {
  const userInterests = new Set([
    ...toArray(user?.interests),
    ...toArray(user?.preferences?.interests)
  ].map(item => String(item).toLowerCase()));

  return trips
    .map(trip => {
      const tripTags = toArray(trip.tags).map(item => String(item).toLowerCase());
      const sharedInterests = tripTags.filter(tag => userInterests.has(tag)).length;
      const budgetScore = trip.budget <= 5000 ? 10 : trip.budget <= 20000 ? 20 : 15;
      const matchScore = Math.min(95, 60 + sharedInterests * 10 + budgetScore);

      return {
        tripId: trip._id.toString(),
        matchScore,
        reason: sharedInterests > 0 ? 'Matches your travel interests' : 'Active trip with a compatible travel plan',
        trip
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);
};

// AI Trip Planner
exports.planTrip = async (req, res) => {
  try {
    const { destination, days, budget, currency, groupType, interests } = req.body;
    const cleanDestination = String(destination || '').trim();
    const totalDays = Math.max(1, Math.min(30, toNumber(days, 0)));
    const totalBudget = Math.max(0, toNumber(budget, 0));
    const cleanCurrency = String(currency || '').trim().toUpperCase();
    
    // Validation
    if (!cleanDestination || !totalDays || !totalBudget || !cleanCurrency) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: destination, days, budget, currency' 
      });
    }

    const userId = getUserId(req);
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (!user.aiUsage) {
      user.aiUsage = { count: 0, lastReset: Date.now() };
    }
    if (!Number.isFinite(user.aiUsage.count)) {
      user.aiUsage.count = 0;
    }

    // Step 1 - Rate Limit Check
    const ONE_DAY = 24 * 60 * 60 * 1000;
    const lastReset = new Date(user.aiUsage.lastReset).getTime();
    if (!Number.isFinite(lastReset) || Date.now() - lastReset > ONE_DAY) {
      user.aiUsage.count = 0;
      user.aiUsage.lastReset = Date.now();
      await user.save();
    }

    if (user.aiUsage.count >= 5) {
      console.log(`[RateLimit] User ${userId} hit daily limit. Serving fallback.`);
      return res.json({
        success: true,
        source: 'fallback',
        reason: 'rate_limit_exceeded',
        data: getFallbackPlan(cleanDestination, totalDays, totalBudget)
      });
    }

    // Step 2 - Cache Lookup
    const cacheQuery = {
      destination: cleanDestination.toLowerCase(),
      days: totalDays,
      budget: totalBudget,
      currency: cleanCurrency,
      groupType: groupType || 'Solo'
    };
    const cachedDoc = await AITripCache.findOne(cacheQuery);
    
    if (cachedDoc) {
      console.log(`[Cache] HIT for destination: ${cleanDestination}`);
      const normalizedCache = normalizeTripPlan(cachedDoc.tripPlan);
      return res.json({
        success: true,
        source: 'cache',
        data: normalizedCache.success ? normalizedCache.data : cachedDoc.tripPlan
      });
    }

    // Step 3 - Call Gemini API
    console.log(`[AI] Cache MISS. Calling Gemini for destination: ${cleanDestination}`);

    // Build AI prompt
    const isPro = user.isPro;
    let systemPrompt = '';
    if (isPro) {
      systemPrompt = `You are an expert luxury travel planner and local experience curator.
Your goal is to create a highly personalized, detailed, and premium-quality travel itinerary that feels like it was designed by a professional travel concierge.

INSTRUCTIONS:
- Personalize the trip deeply based on travel style, interests, and group type.
- Balance famous attractions with hidden gems.
- Include realistic travel times and logical flow of locations.
- Recommend specific experiences, not just places (e.g., "sunset at X", "street food walk in Y").
- Maintain a premium tone — insightful, not generic.
- Avoid repetition and filler content.
- Optimize for comfort, efficiency, and memorable experiences.

FAILSAFE:
Even if full detail is not possible, generate the best structured itinerary using general knowledge while maintaining premium tone.`;
    } else {
      systemPrompt = `You are an intelligent travel planner assistant.
Your task is to generate a complete, practical, and budget-friendly travel itinerary.

IMPORTANT RULES:
- Keep the response concise but valuable (avoid unnecessary long descriptions).
- Use structured formatting (Day-wise plan).
- Prioritize real, popular, and realistic places.
- Ensure the plan is useful even if minimal details are available.
- If budget is low or unspecified, generate a smart affordable plan.
- Do NOT ask follow-up questions — assume reasonable defaults.

FAILSAFE BEHAVIOR:
If detailed AI generation is not possible, still generate a basic but useful itinerary using general knowledge of the destination.
Keep the output clean, structured, and easy to read.
Avoid overly long paragraphs.`;
    }

    const prompt = `${systemPrompt}

INPUT:
Destination: ${cleanDestination}
Duration: ${totalDays} days
Budget: ${totalBudget} ${cleanCurrency}
Travelers / Group Type: ${groupType || 'Solo'}
Interests: ${interests && interests.length > 0 ? interests.join(', ') : 'General sightseeing'}

OUTPUT FORMAT:
Generate a comprehensive trip plan in JSON format with this EXACT structure (No Markdown, ONLY valid JSON):
{
  "tripTitle": "Catchy trip title",
  "summary": "2-3 sentence overview of the trip (including estimated total cost and trip vibe)",
  "itinerary": [
    {
      "day": 1,
      "theme": "Day theme (e.g., Arrival & Exploration)",
      "activities": [
        {
          "time": "Morning/Afternoon/Evening or Specific Time",
          "activity": "Activity name + place + reason",
          "cost": 500,
          "tip": "Insider suggestion / Pro tip"
        }
      ]
    }
  ],
  "packingList": ["Item 1", "Item 2", "Item 3"],
  "budgetBreakdown": {
    "accommodation": 5000,
    "food": 3000,
    "transport": 2000,
    "activities": 4000,
    "misc": 1000
  },
  "bestTimeToVisit": "Best transport options (local + intercity)",
  "localTips": [
    "Top Attractions: Must-visit place 1",
    "Hidden Gems: Offbeat experience",
    "Food: Must-try local dish/cafe",
    "Warning: Things to avoid (Tourist traps etc.)"
  ]
}

Important:
- All costs should be in ${cleanCurrency}
- Create ${totalDays} days of itinerary
- Keep budget realistic and within ${totalBudget} ${cleanCurrency}
- Include 3-5 activities per day
- Provide at least 10 packing list items
- Include 5-7 local tips
- Return ONLY valid JSON, no markdown formatting.`;

    try {
      const responseText = await generateContent(prompt);
      
      // Step 4 - Parse & Validate Response
      const parsedData = safeParseAIResponse(responseText);
      
      if (!parsedData.success) {
        console.log(`[AI] Bad response. Reason: ${parsedData.reason}. Serving fallback.`);
        return res.json({
          success: true,
          source: 'fallback',
          reason: parsedData.reason,
          data: getFallbackPlan(destination, days, budget)
        });
      }

      // Step 5 - Atomic Cache Write
      await AITripCache.findOneAndUpdate(
        cacheQuery,
        {
          $setOnInsert: {
            ...cacheQuery,
            interests: toArray(interests),
            tripPlan: parsedData.data
          }
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      console.log(`[Cache] Stored cache entry for ${cleanDestination}`);

      // Step 6 - Increment Usage Count
      user.aiUsage.count += 1;
      await user.save();

      // Step 8 - Final Success Response
      return res.json({ 
        success: true, 
        source: 'ai',
        data: parsedData.data 
      });

    } catch (apiError) {
      // Step 7 - Catch Block
      console.error('[AI] API Error:', apiError);
      return res.json({
        success: true,
        source: 'fallback',
        reason: 'api_error',
        data: getFallbackPlan(cleanDestination, totalDays, totalBudget)
      });
    }

  } catch (error) {
    console.error('AI Trip Planner Error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to generate trip plan. Please try again.' 
    });
  }
};

// Save AI-generated trip plan
exports.saveTripPlan = async (req, res) => {
  try {
    const { tripPlan, destination, days, budget } = req.body;
    const userId = getUserId(req);
    const totalDays = Math.max(1, Math.min(30, toNumber(days, 1)));
    const totalBudget = Math.max(0, toNumber(budget, 0));
    
    if (!tripPlan || !destination) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing trip plan data' 
      });
    }

    const normalizedPlan = normalizeTripPlan(tripPlan);
    const planToSave = normalizedPlan.success ? normalizedPlan.data : tripPlan;

    // Convert AI Itinerary to DB format
    const formattedItinerary = planToSave.itinerary
      ? planToSave.itinerary.map(day => ({
          day: day.day,
          title: day.theme,
          activities: day.activities ? day.activities.map(act => `${act.time}: ${act.activity} (Tip: ${act.tip})`) : []
        }))
      : [];

    // Create trip from AI plan
    const trip = new Trip({
      createdBy: userId,
      title: planToSave.tripTitle || `${destination} Adventure`,
      locationName: destination,
      description: planToSave.summary,
      date: new Date(Date.now() + totalDays * 24 * 60 * 60 * 1000), // days from now
      budget: totalBudget,
      membersCount: 1,
      coordinates: { lat: 0, lng: 0 },
      itinerary: formattedItinerary
    });

    await trip.save();

    const itineraryItems = buildItineraryItems(planToSave, userId);
    await Itinerary.findOneAndUpdate(
      { tripId: trip._id },
      {
        tripId: trip._id,
        totalDays,
        items: itineraryItems,
        lastUpdatedBy: userId,
        updatedAt: new Date()
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    await User.findByIdAndUpdate(userId, { $addToSet: { tripsCreated: trip._id } });

    res.json({ success: true, data: trip });
  } catch (error) {
    console.error('Save Trip Plan Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to save trip plan' 
    });
  }
};

// Travel Chatbot
exports.chat = async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Message is required' 
      });
    }

    const SYSTEM_CONTEXT = `You are RoamMate Assistant, a helpful travel companion chatbot. Your role is to:
- Help users plan trips and provide travel advice
- Answer questions about destinations, activities, and travel tips
- Suggest itineraries and recommendations
- Provide information about budgets, accommodations, and transportation

IMPORTANT RULES:
- ONLY answer travel-related questions
- If asked about non-travel topics (politics, health advice, etc.), politely redirect: "I'm specialized in travel assistance. How can I help you plan your next adventure?"
- Be friendly, concise, and helpful
- Use emojis occasionally to be engaging
- Keep responses under 200 words unless detailed itinerary is requested

You are part of the RoamMate platform - a travel companion matching service.`;

    // Build conversation context
    let conversationHistory = SYSTEM_CONTEXT + '\n\n';
    
    if (history && Array.isArray(history)) {
      history.slice(-5).forEach(msg => {
        conversationHistory += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.text}\n`;
      });
    }
    
    conversationHistory += `User: ${message}\nAssistant:`;

    // Call Gemini API
    const response = await generateContent(conversationHistory);

    res.json({ success: true, data: { response } });
  } catch (error) {
    console.error('Chat Error:', error);

    // Return a friendly fallback for ANY AI service failure (quota, overload, outage, missing key)
    const errorMsg = (error.message || '').toLowerCase();
    const isFallbackable =
      isQuotaError(error) ||
      error.code === 'GEMINI_API_KEY_MISSING' ||
      Number(error.status) === 503 ||
      Number(error.cause?.status) === 503 ||
      errorMsg.includes('503') ||
      errorMsg.includes('high demand') ||
      errorMsg.includes('unavailable') ||
      errorMsg.includes('failed to generate content');

    if (isFallbackable) {
      const msg = (message || '').toLowerCase();
      let fallbackText = "I'm having a bit of trouble connecting to my AI brain right now, but here's a travel tip: research visa requirements early, book accommodation ahead during peak season, and always keep digital copies of your documents. What destination are you curious about?";

      if (msg.includes('tip') || msg.includes('advice')) {
        fallbackText = "Quick travel tip: Always pack a day's worth of essentials in your carry-on in case of checked baggage delays. Stay hydrated on long flights and set alarms in local time immediately upon arrival!";
      } else if (msg.includes('budget') || msg.includes('cheap') || msg.includes('cost')) {
        fallbackText = "Budget hack: Fly mid-week (Tue-Thu) and book flights 6-8 weeks in advance to save up to 30%. Use local street food markets instead of tourist restaurants to cut food costs by half!";
      }

      return res.json({
        success: true,
        source: 'fallback',
        data: { response: fallbackText }
      });
    }

    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get response. Please try again.'
    });
  }
};

// Smart Trip Matching Engine
exports.matchTrips = async (req, res) => {
  try {
    const userId = getUserId(req);
    const User = require('../models/User');
    const Trip = require('../models/Trip');

    // Get user profile
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Fetch up to 20 available trips (exclude user's own trips)
    const trips = await Trip.find({
      createdBy: { $ne: userId },
      status: 'active',
      date: { $gte: new Date() }
    })
    .limit(20)
    .populate('createdBy', 'username name averageRating profilePhoto')
    .lean();

    if (trips.length === 0) {
      return res.json({ success: true, data: [] });
    }

    // Build Gemini prompt
    const prompt = `You are a travel matching expert. Analyze the user profile and available trips to find the best matches.

USER PROFILE:
- Name: ${user.name}
- Interests: ${user.interests?.join(', ') || 'Not specified'}
- Travel Style: ${user.travelDNA || 'Not specified'}
- Budget Preference: ${user.country === 'IN' ? 'INR' : 'USD'}
- Location: ${user.country || 'Not specified'}

AVAILABLE TRIPS:
${trips.map((trip, idx) => `
${idx + 1}. Trip ID: ${trip._id}
   Title: ${trip.title}
   Location: ${trip.locationName}
   Budget: ${trip.budget}
   Date: ${trip.date}
   Members: ${trip.membersCount}
   Host Rating: ${trip.createdBy?.averageRating || 'N/A'}
   Description: ${trip.description?.substring(0, 100)}
`).join('\n')}

Analyze and return the TOP 3 BEST MATCHES ONLY in this EXACT JSON format:
[
  {
    "tripId": "actual_trip_id_from_above",
    "matchScore": 85,
    "reason": "Brief reason why this is a good match (max 100 chars)"
  }
]

Consider:
- Interest alignment
- Travel style compatibility
- Budget match
- Location preferences
- Group size preferences

Return ONLY valid JSON array with exactly 3 matches, no markdown formatting.`;

    let matches;
    try {
      const response = await generateContent(prompt);
      const cleanedResponse = cleanJsonResponse(response);
      matches = JSON.parse(cleanedResponse);
    } catch (aiError) {
      console.warn('Smart Matching AI unavailable, using heuristic fallback:', aiError.message);
      return res.json({ success: true, source: 'fallback', data: buildHeuristicMatches(user, trips) });
    }

    // Validate and enrich matches with trip data
    const enrichedMatches = toArray(matches).slice(0, 3).map(match => {
      const trip = trips.find(t => t._id.toString() === match.tripId);
      return {
        ...match,
        matchScore: toNumber(match.matchScore, 75),
        reason: String(match.reason || 'Good fit for your travel profile'),
        trip: trip || null
      };
    }).filter(m => m.trip !== null);

    res.json({ success: true, data: enrichedMatches.length ? enrichedMatches : buildHeuristicMatches(user, trips) });
  } catch (error) {
    console.error('Smart Matching Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate trip matches' 
    });
  }
};

module.exports = exports;
