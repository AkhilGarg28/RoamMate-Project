const extractJson = (rawText) => {
  if (typeof rawText !== 'string') {
    return '';
  }

  let cleanText = rawText
    .trim()
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const firstBrace = cleanText.indexOf('{');
  const firstBracket = cleanText.indexOf('[');
  const starts = [firstBrace, firstBracket].filter(index => index >= 0);

  if (starts.length === 0) {
    return cleanText;
  }

  const start = Math.min(...starts);
  const lastBrace = cleanText.lastIndexOf('}');
  const lastBracket = cleanText.lastIndexOf(']');
  const end = Math.max(lastBrace, lastBracket);

  return end >= start ? cleanText.slice(start, end + 1) : cleanText.slice(start);
};

const toNumber = (value, fallback = 0) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  const parsed = Number(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }

  return [];
};

const normalizeActivity = (activity, index) => {
  if (typeof activity === 'string') {
    return {
      time: index === 0 ? 'Morning' : index === 1 ? 'Afternoon' : 'Evening',
      activity,
      cost: 0,
      tip: 'Confirm timings locally before you go.'
    };
  }

  return {
    time: String(activity?.time || (index === 0 ? 'Morning' : index === 1 ? 'Afternoon' : 'Evening')),
    activity: String(activity?.activity || activity?.name || activity?.title || 'Explore a local highlight'),
    cost: toNumber(activity?.cost, 0),
    tip: String(activity?.tip || activity?.notes || 'Keep some buffer time for travel.')
  };
};

const normalizeTripPlan = (parsed) => {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { success: false, data: null, reason: 'invalid_schema' };
  }

  const title = parsed.tripTitle || parsed.title;
  const itinerary = toArray(parsed.itinerary).map((day, index) => {
    const activities = toArray(day?.activities).map(normalizeActivity);

    return {
      day: toNumber(day?.day, index + 1),
      theme: String(day?.theme || day?.title || `Day ${index + 1}`),
      activities: activities.length > 0 ? activities : [normalizeActivity('Explore the best local sights', 0)]
    };
  });

  const budgetBreakdown = parsed.budgetBreakdown && typeof parsed.budgetBreakdown === 'object'
    ? Object.entries(parsed.budgetBreakdown).reduce((acc, [key, value]) => {
        acc[key] = toNumber(value, 0);
        return acc;
      }, {})
    : {};

  if (!title || !parsed.summary || itinerary.length === 0 || Object.keys(budgetBreakdown).length === 0) {
    return { success: false, data: null, reason: 'incomplete_schema' };
  }

  return {
    success: true,
    data: {
      tripTitle: String(title),
      title: String(title),
      summary: String(parsed.summary),
      itinerary,
      packingList: toArray(parsed.packingList).map(String),
      budgetBreakdown,
      bestTimeToVisit: String(parsed.bestTimeToVisit || parsed.transportOptions || 'Check seasonal weather before booking.'),
      localTips: toArray(parsed.localTips || parsed.tips).map(String)
    }
  };
};

const safeParseAIResponse = (rawText) => {
  try {
    const cleanedResponse = extractJson(rawText);
    const parsed = JSON.parse(cleanedResponse);
    return normalizeTripPlan(parsed);
  } catch (error) {
    console.error(`[AI] JSON parse failed: ${error.message}`);
    return { success: false, data: null, reason: 'parse_error' };
  }
};

module.exports = safeParseAIResponse;
module.exports.normalizeTripPlan = normalizeTripPlan;
module.exports.extractJson = extractJson;
