const Experience = require('../models/Experience');
const ExperienceBooking = require('../models/ExperienceBooking');
const User = require('../models/User');

// Create experience (Pro only)
exports.createExperience = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      location,
      price,
      duration,
      maxParticipants,
      images,
      includedItems,
      requirements,
      availableDates
    } = req.body;

    const hostId = req.user.id || req.user._id;
    const hostUser = await User.findById(hostId).select('country');
    const currency = hostUser?.country === 'US' ? 'USD' : 'INR';

    // Validation
    if (!title || !description || !category || !location || !price || !duration || !maxParticipants) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Create experience
    const experience = new Experience({
      hostId,
      title,
      description,
      category,
      location,
      price,
      currency,
      duration,
      maxParticipants,
      images: images || [],
      includedItems: includedItems || [],
      requirements: requirements || [],
      availableDates: availableDates || [],
      status: 'active',
      isProOnly: req.subscription ? true : false
    });

    await experience.save();

    res.json({ success: true, data: experience });
  } catch (error) {
    console.error('Create Experience Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create experience'
    });
  }
};

// Get all experiences
exports.getExperiences = async (req, res) => {
  try {
    const { category, location, minPrice, maxPrice, page = 1, limit = 12 } = req.query;

    let query = { status: 'active' };

    if (category) {
      query.category = category;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    const experiences = await Experience.find(query)
      .populate('hostId', 'username name profilePhoto averageRating isPro')
      .sort({ rating: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Experience.countDocuments(query);

    res.json({
      success: true,
      data: {
        experiences,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      }
    });
  } catch (error) {
    console.error('Get Experiences Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch experiences'
    });
  }
};

// Get single experience
exports.getExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;

    const experience = await Experience.findById(experienceId)
      .populate('hostId', 'username name profilePhoto averageRating totalReviews isPro bio')
      .lean();

    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }

    res.json({ success: true, data: experience });
  } catch (error) {
    console.error('Get Experience Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch experience'
    });
  }
};

// Update experience
exports.updateExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;
    const updates = req.body;
    const userId = req.user.id || req.user._id;

    const experience = await Experience.findById(experienceId);

    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }

    // Check ownership
    if (experience.hostId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the host can update this experience'
      });
    }

    // Update fields
    const allowedUpdates = [
      'title', 'description', 'category', 'location', 'price',
      'duration', 'maxParticipants', 'images', 'includedItems',
      'requirements', 'availableDates', 'status'
    ];

    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        experience[field] = updates[field];
      }
    });

    await experience.save();

    res.json({ success: true, data: experience });
  } catch (error) {
    console.error('Update Experience Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update experience'
    });
  }
};

// Delete experience
exports.deleteExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;
    const userId = req.user.id || req.user._id;

    const experience = await Experience.findById(experienceId);

    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }

    if (experience.hostId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the host can delete this experience'
      });
    }

    await Experience.findByIdAndDelete(experienceId);

    res.json({ success: true, message: 'Experience deleted successfully' });
  } catch (error) {
    console.error('Delete Experience Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete experience'
    });
  }
};

// Book experience
exports.bookExperience = async (req, res) => {
  try {
    const { experienceId } = req.params;
    const { date, participants } = req.body;
    const userId = req.user.id || req.user._id;

    // Validation
    if (!date || !participants) {
      return res.status(400).json({
        success: false,
        error: 'Date and participants are required'
      });
    }

    const experience = await Experience.findById(experienceId);

    if (!experience) {
      return res.status(404).json({
        success: false,
        error: 'Experience not found'
      });
    }

    if (experience.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Experience is not available'
      });
    }

    // Check available date
    const selectedDate = experience.availableDates.find(
      d => new Date(d.date).toDateString() === new Date(date).toDateString()
    );

    if (!selectedDate) {
      return res.status(400).json({
        success: false,
        error: 'Selected date is not available'
      });
    }

    if (selectedDate.bookedSlots + participants > selectedDate.slots) {
      return res.status(400).json({
        success: false,
        error: 'Not enough slots available'
      });
    }

    // Calculate total price
    const totalPrice = experience.price * participants;

    // Create booking
    const booking = new ExperienceBooking({
      experienceId,
      userId,
      date: new Date(date),
      participants,
      totalPrice,
      currency: experience.currency,
      status: 'pending',
      transactionId: 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9)
    });

    await booking.save();

    // Update booked slots
    selectedDate.bookedSlots += participants;
    await experience.save();

    // Populate booking
    await booking.populate('experienceId', 'title location images');
    await booking.populate('userId', 'name email');

    res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Book Experience Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to book experience'
    });
  }
};

// Get user's bookings
exports.getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { status } = req.query;

    let query = { userId };

    if (status) {
      query.status = status;
    }

    const bookings = await ExperienceBooking.find(query)
      .populate('experienceId', 'title location images hostId')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error('Get My Bookings Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings'
    });
  }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason } = req.body;
    const userId = req.user.id || req.user._id;

    const booking = await ExperienceBooking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    if (booking.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Booking is already cancelled'
      });
    }

    // Update booking
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancelReason = reason || 'User cancelled';

    await booking.save();

    // Update experience slots
    const experience = await Experience.findById(booking.experienceId);
    if (experience) {
      const dateSlot = experience.availableDates.find(
        d => new Date(d.date).toDateString() === new Date(booking.date).toDateString()
      );
      if (dateSlot) {
        dateSlot.bookedSlots -= booking.participants;
        await experience.save();
      }
    }

    res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Cancel Booking Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel booking'
    });
  }
};

module.exports = exports;
