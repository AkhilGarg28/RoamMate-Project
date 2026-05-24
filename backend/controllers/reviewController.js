const Review = require('../models/Review');
const User = require('../models/User');
const Trip = require('../models/Trip');

// Submit a review
exports.submitReview = async (req, res) => {
  try {
    const { revieweeId, tripId, rating, comment, type } = req.body;
    const reviewerId = req.user._id;

    // Validation
    if (!revieweeId || !tripId || !rating || !comment || !type) {
      return res.status(400).json({ 
        success: false, 
        error: 'All fields are required' 
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ 
        success: false, 
        error: 'Rating must be between 1 and 5' 
      });
    }

    // Check if trip exists and has ended
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({ 
        success: false, 
        error: 'Trip not found' 
      });
    }

    if (new Date(trip.date) > new Date()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot review until trip has ended' 
      });
    }

    // Check if reviewer was part of the trip
    const isHost = trip.host.toString() === reviewerId.toString();
    const isMember = trip.members?.some(m => m.toString() === reviewerId.toString());
    
    if (!isHost && !isMember) {
      return res.status(403).json({ 
        success: false, 
        error: 'You must be part of the trip to leave a review' 
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({
      reviewerId,
      revieweeId,
      tripId
    });

    if (existingReview) {
      return res.status(400).json({ 
        success: false, 
        error: 'You have already reviewed this person for this trip' 
      });
    }

    // Create review
    const review = new Review({
      reviewerId,
      revieweeId,
      tripId,
      rating,
      comment,
      type
    });

    await review.save();

    // Update reviewee's rating stats
    await updateUserRating(revieweeId);

    // Populate reviewer info
    await review.populate('reviewerId', 'name photoUrl');

    res.json({ success: true, data: review });
  } catch (error) {
    console.error('Submit Review Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to submit review' 
    });
  }
};

// Get reviews for a user
exports.getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const reviews = await Review.find({ revieweeId: userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('reviewerId', 'name photoUrl')
      .populate('tripId', 'title locationName')
      .lean();

    const total = await Review.countDocuments({ revieweeId: userId });

    res.json({ 
      success: true, 
      data: {
        reviews,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      }
    });
  } catch (error) {
    console.error('Get User Reviews Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch reviews' 
    });
  }
};

// Helper function to update user rating
async function updateUserRating(userId) {
  try {
    const reviews = await Review.find({ revieweeId: userId });
    
    if (reviews.length === 0) return;

    // Calculate average rating
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    // Calculate rating breakdown
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      breakdown[review.rating]++;
    });

    // Update user
    await User.findByIdAndUpdate(userId, {
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: reviews.length,
      ratingBreakdown: breakdown
    });
  } catch (error) {
    console.error('Update User Rating Error:', error);
  }
}

module.exports = exports;
