const getFallbackPlan = (destination, days, budget) => {
  const dest = (destination || '').toLowerCase();
  const totalDays = Math.max(1, Math.min(30, Number(days) || 3));
  const totalBudget = Math.max(0, Number(budget) || 0);
  
  const basePlans = {
    goa: {
      title: "Vibrant Goa Retreat",
      summary: "Experience the perfect mix of pristine beaches, Portuguese heritage, and vibrant nightlife in Goa.",
      itinerary: [
        { day: 1, activities: ["Arrive and relax at Baga Beach", "Evening stroll at Tito's Lane"] },
        { day: 2, activities: ["Visit the Basilica of Bom Jesus", "Explore Fort Aguada"] },
        { day: 3, activities: ["Water sports at Calangute", "Sunset cruise on the Mandovi River"] }
      ],
      budgetBreakdown: { accommodation: 4000, food: 3000, transport: 1500, activities: 2000, misc: 1000 },
      tips: ["Rent a scooter for easy commuting", "Try local Goan fish curry", "Carry cash for beach shacks"]
    },
    manali: {
      title: "Majestic Manali Adventure",
      summary: "A refreshing escape into the snow-capped mountains, featuring scenic valleys and thrilling adventure sports.",
      itinerary: [
        { day: 1, activities: ["Arrive and explore Mall Road", "Visit Hadimba Temple"] },
        { day: 2, activities: ["Day trip to Solang Valley for paragliding", "Relax at Vashisht Hot Springs"] },
        { day: 3, activities: ["Trek to Jogini Waterfalls", "Evening cafe hopping in Old Manali"] }
      ],
      budgetBreakdown: { accommodation: 3500, food: 2500, transport: 2000, activities: 3000, misc: 1000 },
      tips: ["Pack heavy woolens if traveling in winter", "Bargain well with taxi drivers", "Start your day trips early"]
    },
    jaipur: {
      title: "Royal Jaipur Heritage Tour",
      summary: "Dive into the rich Rajputana history with stunning forts, palaces, and vibrant bazaars in the Pink City.",
      itinerary: [
        { day: 1, activities: ["Visit Hawa Mahal", "Explore City Palace and Jantar Mantar"] },
        { day: 2, activities: ["Morning tour of Amber Fort", "Elephant ride or Jeep safari"] },
        { day: 3, activities: ["Shopping at Johari Bazaar", "Sunset view from Nahargarh Fort"] }
      ],
      budgetBreakdown: { accommodation: 3000, food: 2000, transport: 1500, activities: 2500, misc: 1000 },
      tips: ["Wear comfortable shoes for walking in forts", "Try the local pyaaz kachori", "Stay hydrated during the day"]
    },
    paris: {
      title: "Romantic Paris Getaway",
      summary: "Discover the city of love, featuring world-class art, iconic architecture, and exquisite French cuisine.",
      itinerary: [
        { day: 1, activities: ["Eiffel Tower visit", "Seine River Cruise in the evening"] },
        { day: 2, activities: ["Explore the Louvre Museum", "Walk through the Tuileries Garden"] },
        { day: 3, activities: ["Visit Notre-Dame Cathedral", "Wander around Montmartre and Sacré-Cœur"] }
      ],
      budgetBreakdown: { accommodation: 8000, food: 5000, transport: 2000, activities: 4000, misc: 2000 },
      tips: ["Learn a few basic French phrases", "Beware of pickpockets in crowded tourist areas", "Buy museum passes in advance"]
    },
    generic: {
      title: `Amazing Trip to ${destination || 'Unknown'}`,
      summary: "A wonderful balanced itinerary covering the best local spots, culinary delights, and top attractions.",
      itinerary: [
        { day: 1, activities: ["Arrival and check-in", "Explore the main city center"] },
        { day: 2, activities: ["Visit the top local attraction", "Try authentic local cuisine for dinner"] },
        { day: 3, activities: ["Relaxing morning", "Souvenir shopping and departure"] }
      ],
      budgetBreakdown: {
        accommodation: totalBudget * 0.4 || 4000,
        food: totalBudget * 0.3 || 3000,
        transport: totalBudget * 0.1 || 1000,
        activities: totalBudget * 0.15 || 1500,
        misc: totalBudget * 0.05 || 500
      },
      tips: ["Keep local emergency numbers handy", "Try to walk as much as possible to explore", "Respect local culture and traditions"]
    }
  };

  let selectedPlan;
  if (dest.includes('goa')) selectedPlan = basePlans.goa;
  else if (dest.includes('manali')) selectedPlan = basePlans.manali;
  else if (dest.includes('jaipur')) selectedPlan = basePlans.jaipur;
  else if (dest.includes('paris')) selectedPlan = basePlans.paris;
  else selectedPlan = basePlans.generic;

  // Deep clone to avoid mutating the base plan
  const plan = JSON.parse(JSON.stringify(selectedPlan));

  // Dynamically adjust itinerary length to match `days`
  if (plan.itinerary.length < totalDays) {
    let dayCounter = plan.itinerary.length + 1;
    while (plan.itinerary.length < totalDays) {
      plan.itinerary.push({
        day: dayCounter,
        activities: ["Leisure day to explore hidden gems", "Local cafe hopping or relaxation"]
      });
      dayCounter++;
    }
  } else if (plan.itinerary.length > totalDays) {
    plan.itinerary = plan.itinerary.slice(0, totalDays);
  }

  // To support the existing frontend schema gracefully, we will add tripTitle and localTips 
  // without breaking the requested schema (title, tips).
  plan.tripTitle = plan.title;
  plan.localTips = plan.tips;
  plan.packingList = [
    "Comfortable shoes",
    "Water bottle",
    "Camera",
    "Power bank",
    "Travel adapter",
    "Light jacket",
    "Day bag",
    "Basic medicines",
    "Identity documents",
    "Offline maps"
  ];
  plan.bestTimeToVisit = "Year-round depending on preference";

  // Map activities to the frontend's expected object format to prevent UI crashing,
  // but keeping them as Strings inside the fallback core logic as requested.
  plan.itinerary = plan.itinerary.map(day => ({
    ...day,
    theme: "Exploration",
    activities: day.activities.map(act => ({
      time: "Flexible",
      activity: act,
      cost: 0,
      tip: "Enjoy the experience"
    }))
  }));

  return plan;
};

module.exports = getFallbackPlan;
