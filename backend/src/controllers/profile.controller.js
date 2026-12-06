import crypto from 'node:crypto';
import Profile from '../models/Profile.js';

// Create a consistent SHA-256 hash of the user's email for privacy-safe matching
const hashEmail = (email) => {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
};

// Calculate age in years from a date of birth
const getAge = (dob) => {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

// GET /api/me - Return the logged-in Better Auth user and their Profile (if created)
export const getMe = async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ userId: req.user.id });

    res.status(200).json({
      user: {
        id: req.user.id,
        email: req.user.email,
        name: req.user.name,
        image: req.user.image,
        emailVerified: req.user.emailVerified,
      },
      profile,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/profile/onboarding - Complete the 4-step onboarding wizard
export const completeOnboarding = async (req, res, next) => {
  try {
    const {
      name,
      dob,
      gender,
      seekingGenders,
      location,
      work,
      education,
      vitals,
      prompts,
      media,
    } = req.body;

    if (!name || !dob || !gender) {
      return res.status(400).json({ message: 'Name, birthday, and gender are required.' });
    }

    if (getAge(dob) < 18) {
      return res.status(400).json({ message: 'You must be at least 18 years old.' });
    }

    if (!Array.isArray(seekingGenders) || seekingGenders.length === 0) {
      return res.status(400).json({ message: 'Please select at least one gender preference.' });
    }

    if (!Array.isArray(prompts) || prompts.length !== 3) {
      return res.status(400).json({ message: 'Please answer 3 prompts.' });
    }

    if (!Array.isArray(media) || media.length < 3 || media.length > 6) {
      return res.status(400).json({ message: 'Please upload between 3 and 6 photos.' });
    }

    const updateData = {
      userId: req.user.id,
      name: name.trim(),
      dob: new Date(dob),
      gender,
      location: location || { type: 'Point', coordinates: [0, 0], displayName: '' },
      work: work || { isVisible: true },
      education: education || { highestDegreeLevel: 'NONE', isVisible: true },
      vitals: vitals || {},
      prompts: prompts.map((p, idx) => ({
        question: p.question,
        answer: p.answer,
        position: idx,
      })),
      media: media.map((m, idx) => ({
        url: m.url,
        publicId: m.publicId,
        mediaType: m.mediaType || 'IMAGE',
        position: idx,
      })),
      'preferences.seekingGenders': seekingGenders,
      onboardingComplete: true,
      lastActiveAt: new Date(),
    };

    if (req.user.email) {
      updateData.emailHash = hashEmail(req.user.email);
    }

    const profile = await Profile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({ profile });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

// PUT /api/profile/preferences - Save filter preferences, dealbreakers, and temporary feedFilters
export const updatePreferences = async (req, res, next) => {
  try {
    const { preferences, feedFilters } = req.body;

    const updateFields = { lastActiveAt: new Date() };
    if (preferences) {
      updateFields.preferences = preferences;
    }
    if (feedFilters) {
      updateFields.feedFilters = feedFilters;
    }

    const profile = await Profile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found. Complete onboarding first.' });
    }

    res.status(200).json({
      preferences: profile.preferences,
      feedFilters: profile.feedFilters,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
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
      profile,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/profile/me - Create or update the logged-in user's dating profile
export const upsertMyProfile = async (req, res, next) => {
  try {
    const { userId, emailHash, ...profileFields } = req.body;

    if (profileFields.media !== undefined) {
      if (
        !Array.isArray(profileFields.media) ||
        profileFields.media.length < 3 ||
        profileFields.media.length > 6
      ) {
        return res
          .status(400)
          .json({ message: 'Please keep between 3 and 6 photos on your profile.' });
      }
      profileFields.media = profileFields.media.map((m, idx) => ({
        url: m.url,
        publicId: m.publicId,
        mediaType: m.mediaType || 'IMAGE',
        position: idx,
      }));
    }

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
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({ profile });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};
