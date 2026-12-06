import crypto from 'node:crypto';
import Profile from '../models/Profile.js';

// Create a consistent SHA-256 hash of the user's email for privacy-safe matching
const hashEmail = (email) => {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
};

// GET /api/profile/me - Get the logged-in user's dating profile
export const getMyProfile = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ userId: req.user.id });

    res.status(200).json({
      user: {
        id: req.user.id,
        email: req.user.email,
        name: req.user.name,
        emailVerified: req.user.emailVerified,
      },
      profile, // null if user hasn't completed onboarding yet
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/profile/me - Create or update the logged-in user's dating profile
export const upsertMyProfile = async (req, res, next) => {
  try {
    // Prevent clients from overriding userId or emailHash
    const { userId, emailHash, ...profileFields } = req.body;

    const updateData = {
      ...profileFields,
      userId: req.user.id,
      lastActiveAt: new Date(),
    };

    if (req.user.email) {
      updateData.emailHash = hashEmail(req.user.email);
    }

    const profile = await Profile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updateData },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({ profile });
  } catch (error) {
    // Return 400 for Mongoose validation errors instead of 500
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};
