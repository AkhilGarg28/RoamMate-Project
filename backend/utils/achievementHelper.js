const Achievement = require('../models/Achievement');
const TravelPassport = require('../models/TravelPassport');

const ACHIEVEMENT_DEFINITIONS = {
  first_trip: {
    title: 'First Adventure',
    description: 'Joined your first trip',
    icon: 'flight_takeoff',
    points: 10
  },
  trip_creator: {
    title: 'Trip Organizer',
    description: 'Created your first trip',
    icon: 'add_circle',
    points: 15
  },
  social_butterfly: {
    title: 'Social Butterfly',
    description: 'Connected with 10 travelers',
    icon: 'groups',
    points: 20
  },
  verified_traveler: {
    title: 'Verified Traveler',
    description: 'Completed identity verification',
    icon: 'verified',
    points: 25
  },
  quiz_master: {
    title: 'Quiz Master',
    description: 'Completed the Travel DNA quiz',
    icon: 'psychology',
    points: 15
  },
  reviewer: {
    title: 'Helpful Reviewer',
    description: 'Left 5 reviews',
    icon: 'rate_review',
    points: 20
  },
  explorer: {
    title: 'Explorer',
    description: 'Visited 5 different countries',
    icon: 'explore',
    points: 30
  },
  pro_member: {
    title: 'Pro Member',
    description: 'Upgraded to RoamMate Pro',
    icon: 'workspace_premium',
    points: 50
  },
  experience_host: {
    title: 'Experience Host',
    description: 'Hosted your first experience',
    icon: 'event',
    points: 25
  },
  globe_trotter: {
    title: 'Globe Trotter',
    description: 'Completed 10 trips',
    icon: 'public',
    points: 50
  }
};

// Award achievement to user
const awardAchievement = async (userId, type) => {
  try {
    // Check if achievement already exists
    const existing = await Achievement.findOne({ userId, type });
    if (existing) {
      return null; // Already awarded
    }

    const definition = ACHIEVEMENT_DEFINITIONS[type];
    if (!definition) {
      return null;
    }

    // Create achievement
    const achievement = new Achievement({
      userId,
      type,
      title: definition.title,
      description: definition.description,
      icon: definition.icon,
      points: definition.points
    });

    await achievement.save();

    // Update passport points
    let passport = await TravelPassport.findOne({ userId });
    if (!passport) {
      passport = new TravelPassport({ userId });
    }

    passport.totalPoints += definition.points;
    
    // Calculate level (every 100 points = 1 level)
    passport.level = Math.floor(passport.totalPoints / 100) + 1;

    await passport.save();

    return achievement;
  } catch (error) {
    console.error('Award Achievement Error:', error);
    return null;
  }
};

// Check and award achievements based on user actions
const checkAchievements = async (userId, action, data = {}) => {
  const achievements = [];

  switch (action) {
    case 'trip_joined':
      const firstTrip = await awardAchievement(userId, 'first_trip');
      if (firstTrip) achievements.push(firstTrip);
      break;

    case 'trip_created':
      const tripCreator = await awardAchievement(userId, 'trip_creator');
      if (tripCreator) achievements.push(tripCreator);
      break;

    case 'verified':
      const verified = await awardAchievement(userId, 'verified_traveler');
      if (verified) achievements.push(verified);
      break;

    case 'quiz_completed':
      const quizMaster = await awardAchievement(userId, 'quiz_master');
      if (quizMaster) achievements.push(quizMaster);
      break;

    case 'review_submitted':
      // Check if user has 5 reviews
      if (data.reviewCount >= 5) {
        const reviewer = await awardAchievement(userId, 'reviewer');
        if (reviewer) achievements.push(reviewer);
      }
      break;

    case 'pro_subscribed':
      const proMember = await awardAchievement(userId, 'pro_member');
      if (proMember) achievements.push(proMember);
      break;

    case 'experience_created':
      const expHost = await awardAchievement(userId, 'experience_host');
      if (expHost) achievements.push(expHost);
      break;

    case 'trip_completed':
      // Check if user has completed 10 trips
      if (data.completedTrips >= 10) {
        const globeTrotter = await awardAchievement(userId, 'globe_trotter');
        if (globeTrotter) achievements.push(globeTrotter);
      }
      break;
  }

  return achievements;
};

module.exports = {
  awardAchievement,
  checkAchievements,
  ACHIEVEMENT_DEFINITIONS
};
