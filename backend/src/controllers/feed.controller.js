import Profile from '../models/Profile.js';
import Interaction from '../models/Interaction.js';

// Helper to convert an age in years into a birth date cutoff
const yearsAgoDate = (years) => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date;
};

// GET /api/feed/discover - Ranked feed of profiles matching user's preferences & dealbreakers
export const getDiscoverFeed = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const myProfile = await Profile.findOne({ userId: myId }).lean();

    if (!myProfile || !myProfile.onboardingComplete) {
      return res.status(400).json({ message: 'Complete onboarding before browsing feed.' });
    }

    // Step 1: Exclude users we already liked or passed
    const seenIds = await Interaction.find({ actorId: myId }).distinct('targetId');
    const excludedIds = [myId, ...seenIds];

    const prefs = myProfile.preferences || {};
    const dealbreakers = prefs.dealbreakers || {};
    const feedFilters = myProfile.feedFilters || {};

    // Check if the user has real GPS coordinates (not default [0, 0])
    const coords = myProfile.location?.coordinates || [0, 0];
    const hasCoords = coords[0] !== 0 || coords[1] !== 0;

    // Step 2: Build $match filters
    const matchFilter = {
      userId: { $nin: excludedIds },
      onboardingComplete: true,
    };

    // Gender preference (multi-select, unless 'ALL' is chosen)
    if (Array.isArray(prefs.seekingGenders) && prefs.seekingGenders.length > 0) {
      if (!prefs.seekingGenders.includes('ALL')) {
        matchFilter.gender = { $in: prefs.seekingGenders };
      }
    }

    // Strict dealbreakers
    if (dealbreakers.age) {
      const minAge = prefs.minAge ?? 18;
      const maxAge = prefs.maxAge ?? 60;
      matchFilter.dob = {
        $lte: yearsAgoDate(minAge),
        $gte: yearsAgoDate(maxAge + 1),
      };
    }

    if (dealbreakers.height && (prefs.minHeightCm || prefs.maxHeightCm)) {
      matchFilter['vitals.heightCm'] = {};
      if (prefs.minHeightCm) matchFilter['vitals.heightCm'].$gte = prefs.minHeightCm;
      if (prefs.maxHeightCm) matchFilter['vitals.heightCm'].$lte = prefs.maxHeightCm;
    }

    if (dealbreakers.datingIntention && prefs.datingIntentions?.length) {
      matchFilter['vitals.datingIntention'] = { $in: prefs.datingIntentions };
    }
    if (dealbreakers.familyPlans && prefs.familyPlans?.length) {
      matchFilter['vitals.familyPlans'] = { $in: prefs.familyPlans };
    }
    if (dealbreakers.drinking && prefs.drinking?.length) {
      matchFilter['vitals.drinking'] = { $in: prefs.drinking };
    }
    if (dealbreakers.smoking && prefs.smoking?.length) {
      matchFilter['vitals.smoking'] = { $in: prefs.smoking };
    }
    if (dealbreakers.education && prefs.educationLevels?.length) {
      matchFilter['education.highestDegreeLevel'] = { $in: prefs.educationLevels };
    }
    if (dealbreakers.ethnicity && prefs.ethnicities?.length) {
      matchFilter['vitals.ethnicity'] = { $in: prefs.ethnicities };
    }
    if (dealbreakers.religion && prefs.religions?.length) {
      matchFilter['vitals.religion'] = { $in: prefs.religions };
    }

    // Temporary quick discovery filters
    if (feedFilters.newHere) {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      matchFilter.createdAt = { $gte: sevenDaysAgo };
    }
    if (feedFilters.activeToday) {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      matchFilter.lastActiveAt = { $gte: oneDayAgo };
    }

    // Step 3: Score soft preferences (+20 each when dealbreaker is false)
    const softScores = [];

    if (!dealbreakers.age) {
      const minAge = prefs.minAge ?? 18;
      const maxAge = prefs.maxAge ?? 60;
      softScores.push({
        $cond: [
          {
            $and: [
              { $lte: ['$dob', yearsAgoDate(minAge)] },
              { $gte: ['$dob', yearsAgoDate(maxAge + 1)] },
            ],
          },
          20,
          0,
        ],
      });
    }

    if (!dealbreakers.datingIntention && prefs.datingIntentions?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.datingIntention', prefs.datingIntentions] }, 20, 0],
      });
    }
    if (!dealbreakers.familyPlans && prefs.familyPlans?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.familyPlans', prefs.familyPlans] }, 20, 0],
      });
    }
    if (!dealbreakers.drinking && prefs.drinking?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.drinking', prefs.drinking] }, 20, 0],
      });
    }
    if (!dealbreakers.smoking && prefs.smoking?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.smoking', prefs.smoking] }, 20, 0],
      });
    }
    if (!dealbreakers.education && prefs.educationLevels?.length) {
      softScores.push({
        $cond: [{ $in: ['$education.highestDegreeLevel', prefs.educationLevels] }, 15, 0],
      });
    }
    if (!dealbreakers.ethnicity && prefs.ethnicities?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.ethnicity', prefs.ethnicities] }, 20, 0],
      });
    }
    if (!dealbreakers.religion && prefs.religions?.length) {
      softScores.push({
        $cond: [{ $in: ['$vitals.religion', prefs.religions] }, 20, 0],
      });
    }
    if (!dealbreakers.height && prefs.minHeightCm && prefs.maxHeightCm) {
      softScores.push({
        $cond: [
          {
            $and: [
              { $gte: ['$vitals.heightCm', prefs.minHeightCm] },
              { $lte: ['$vitals.heightCm', prefs.maxHeightCm] },
            ],
          },
          20,
          0,
        ],
      });
    }

    const geoNearStage = {
      near: { type: 'Point', coordinates: coords },
      distanceField: 'distanceMeters',
      spherical: true,
    };

    if (dealbreakers.distance && hasCoords) {
      geoNearStage.maxDistance = (prefs.maxDistanceKm || 50) * 1000;
    }

    const profiles = await Profile.aggregate([
      { $geoNear: geoNearStage },
      { $match: matchFilter },
      {
        $addFields: {
          score: softScores.length > 0 ? { $add: softScores } : 0,
          distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 0] },
        },
      },
      { $sort: { score: -1, lastActiveAt: -1 } },
      { $limit: 15 },
      { $project: { emailHash: 0, preferences: 0, feedFilters: 0 } },
    ]);

    res.status(200).json({ profiles });
  } catch (error) {
    next(error);
  }
};
