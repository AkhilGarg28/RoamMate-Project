const Verification = require('../models/Verification');
const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/verification');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, PNG) and PDF files are allowed'));
    }
  }
}).fields([
  { name: 'frontImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 },
  { name: 'selfie', maxCount: 1 }
]);

// Submit verification
exports.submitVerification = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ 
        success: false, 
        error: err.message || 'File upload error' 
      });
    }

    try {
      const { idType, idNumber } = req.body;
      const userId = req.user.id || req.user._id;

      // Validation
      if (!idType || !idNumber) {
        return res.status(400).json({ 
          success: false, 
          error: 'ID type and number are required' 
        });
      }

      if (!req.files || !req.files.frontImage || !req.files.selfie) {
        return res.status(400).json({ 
          success: false, 
          error: 'Front image and selfie are required' 
        });
      }

      // Check if user already has a verification
      const existingVerification = await Verification.findOne({ userId });

      if (existingVerification && existingVerification.status === 'pending') {
        return res.status(400).json({ 
          success: false, 
          error: 'You already have a pending verification request' 
        });
      }

      if (existingVerification && existingVerification.status === 'approved') {
        return res.status(400).json({ 
          success: false, 
          error: 'You are already verified' 
        });
      }

      // Build file URLs
      const frontImageUrl = `/uploads/verification/${req.files.frontImage[0].filename}`;
      const selfieUrl = `/uploads/verification/${req.files.selfie[0].filename}`;
      const backImageUrl = req.files.backImage 
        ? `/uploads/verification/${req.files.backImage[0].filename}` 
        : null;

      // Create or update verification
      let verification;

      if (existingVerification) {
        // Update rejected verification
        existingVerification.idType = idType;
        existingVerification.idNumber = idNumber;
        existingVerification.frontImageUrl = frontImageUrl;
        existingVerification.backImageUrl = backImageUrl;
        existingVerification.selfieUrl = selfieUrl;
        existingVerification.status = 'pending';
        existingVerification.submittedAt = new Date();
        existingVerification.rejectionReason = undefined;
        existingVerification.reviewedBy = undefined;
        existingVerification.reviewedAt = undefined;

        verification = await existingVerification.save();
      } else {
        // Create new verification
        verification = new Verification({
          userId,
          idType,
          idNumber,
          frontImageUrl,
          backImageUrl,
          selfieUrl
        });

        await verification.save();
      }

      res.json({ success: true, data: verification });
    } catch (error) {
      console.error('Submit Verification Error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to submit verification' 
      });
    }
  });
};

// Get user's verification status
exports.getVerificationStatus = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const verification = await Verification.findOne({ userId }).lean();

    if (!verification) {
      return res.json({ 
        success: true, 
        data: { status: 'not_submitted' } 
      });
    }

    res.json({ success: true, data: verification });
  } catch (error) {
    console.error('Get Verification Status Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch verification status' 
    });
  }
};

// Get all pending verifications (admin only)
exports.getPendingVerifications = async (req, res) => {
  try {
    // TODO: Add admin check middleware
    const verifications = await Verification.find({ status: 'pending' })
      .populate('userId', 'username name email profilePhoto')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ success: true, data: verifications });
  } catch (error) {
    console.error('Get Pending Verifications Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch pending verifications' 
    });
  }
};

// Approve verification (admin only)
exports.approveVerification = async (req, res) => {
  try {
    const { verificationId } = req.params;
    const adminId = req.user.id || req.user._id;

    const verification = await Verification.findById(verificationId);

    if (!verification) {
      return res.status(404).json({ 
        success: false, 
        error: 'Verification not found' 
      });
    }

    if (verification.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        error: 'Verification is not pending' 
      });
    }

    // Update verification
    verification.status = 'approved';
    verification.reviewedBy = adminId;
    verification.reviewedAt = new Date();

    await verification.save();

    // Update user's verified status
    await User.findByIdAndUpdate(verification.userId, { isVerified: true });

    res.json({ success: true, data: verification });
  } catch (error) {
    console.error('Approve Verification Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to approve verification' 
    });
  }
};

// Reject verification (admin only)
exports.rejectVerification = async (req, res) => {
  try {
    const { verificationId } = req.params;
    const { reason } = req.body;
    const adminId = req.user.id || req.user._id;

    if (!reason) {
      return res.status(400).json({ 
        success: false, 
        error: 'Rejection reason is required' 
      });
    }

    const verification = await Verification.findById(verificationId);

    if (!verification) {
      return res.status(404).json({ 
        success: false, 
        error: 'Verification not found' 
      });
    }

    if (verification.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        error: 'Verification is not pending' 
      });
    }

    // Update verification
    verification.status = 'rejected';
    verification.reviewedBy = adminId;
    verification.reviewedAt = new Date();
    verification.rejectionReason = reason;

    await verification.save();

    res.json({ success: true, data: verification });
  } catch (error) {
    console.error('Reject Verification Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to reject verification' 
    });
  }
};

module.exports = exports;
