const TravelPassport = require('../models/TravelPassport');
const Achievement = require('../models/Achievement');
const { ACHIEVEMENT_DEFINITIONS } = require('../utils/achievementHelper');

// Get user's travel passport
exports.getPassport = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id || req.user._id;

    let passport = await TravelPassport.findOne({ userId })
      .populate('userId', 'username name profilePhoto')
      .lean();

    if (!passport) {
      // Create default passport
      passport = new TravelPassport({ userId });
      await passport.save();
      passport = await TravelPassport.findOne({ userId })
        .populate('userId', 'username name profilePhoto')
        .lean();
    }

    // Get achievements
    const achievements = await Achievement.find({ userId })
      .sort({ unlockedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: {
        passport,
        achievements
      }
    });
  } catch (error) {
    console.error('Get Passport Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch passport'
    });
  }
};

// Add country to passport
exports.addCountry = async (req, res) => {
  try {
    const { country, tripId } = req.body;
    const userId = req.user.id || req.user._id;

    if (!country) {
      return res.status(400).json({
        success: false,
        error: 'Country is required'
      });
    }

    let passport = await TravelPassport.findOne({ userId });

    if (!passport) {
      passport = new TravelPassport({ userId });
    }

    // Check if country already exists
    const exists = passport.countriesVisited.some(c => c.country === country);

    if (!exists) {
      passport.countriesVisited.push({
        country,
        tripId: tripId || null
      });

      await passport.save();
    }

    res.json({ success: true, data: passport });
  } catch (error) {
    console.error('Add Country Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add country'
    });
  }
};

// Add city to passport
exports.addCity = async (req, res) => {
  try {
    const { city, country, tripId } = req.body;
    const userId = req.user.id || req.user._id;

    if (!city || !country) {
      return res.status(400).json({
        success: false,
        error: 'City and country are required'
      });
    }

    let passport = await TravelPassport.findOne({ userId });

    if (!passport) {
      passport = new TravelPassport({ userId });
    }

    // Check if city already exists
    const exists = passport.citiesVisited.some(
      c => c.city === city && c.country === country
    );

    if (!exists) {
      passport.citiesVisited.push({
        city,
        country,
        tripId: tripId || null
      });

      await passport.save();
    }

    res.json({ success: true, data: passport });
  } catch (error) {
    console.error('Add City Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add city'
    });
  }
};

// Get leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const leaderboard = await TravelPassport.find()
      .populate('userId', 'username name profilePhoto isPro')
      .sort({ totalPoints: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({ success: true, data: leaderboard });
  } catch (error) {
    console.error('Get Leaderboard Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaderboard'
    });
  }
};

// Get all available achievements
exports.getAvailableAchievements = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    // Get user's unlocked achievements
    const unlocked = await Achievement.find({ userId }).lean();
    const unlockedTypes = unlocked.map(a => a.type);

    // Build list of all achievements with unlock status
    const allAchievements = Object.entries(ACHIEVEMENT_DEFINITIONS).map(([type, def]) => ({
      type,
      title: def.title,
      description: def.description,
      icon: def.icon,
      points: def.points,
      unlocked: unlockedTypes.includes(type),
      unlockedAt: unlocked.find(a => a.type === type)?.unlockedAt || null
    }));

    res.json({ success: true, data: allAchievements });
  } catch (error) {
    console.error('Get Available Achievements Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch achievements'
    });
  }
};

module.exports = exports;
