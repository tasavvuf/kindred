import Interaction from '../models/Interaction.js';
import Match from '../models/Match.js';
import Profile from '../models/Profile.js';

// Haversine distance in km for ?sort=nearby
const distanceKmBetween = (coordsA = [0, 0], coordsB = [0, 0]) => {
  const [lon1, lat1] = coordsA;
  const [lon2, lat2] = coordsB;
  if ((lon1 === 0 && lat1 === 0) || (lon2 === 0 && lat2 === 0)) {
    return Number.MAX_SAFE_INTEGER;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Helper to resolve a readable snapshot of the liked photo, prompt, or voice prompt
const getItemSnapshot = (profile, targetItemType, targetItemId) => {
  if (!profile || !targetItemType) return null;

  if (targetItemType === 'PROMPT') {
    const prompt = profile.prompts?.find(
      (p) => String(p._id) === String(targetItemId)
    );
    if (prompt) {
      return { itemType: 'PROMPT', snapshotText: prompt.question, answer: prompt.answer };
    }
  }

  if (targetItemType === 'VOICE_PROMPT' && profile.voicePrompt?.question) {
    return {
      itemType: 'VOICE_PROMPT',
      snapshotText: profile.voicePrompt.question,
    };
  }

  if (targetItemType === 'MEDIA') {
    const photo = profile.media?.find(
      (m) => String(m._id) === String(targetItemId)
    );
    if (photo) {
      return { itemType: 'MEDIA', snapshotText: photo.url };
    }
  }

  return { itemType: 'PROFILE', snapshotText: profile.media?.[0]?.url || profile.name };
};

// POST /api/interactions - Send a LIKE (with optional item & comment) or PASS
export const createInteraction = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { targetId, action, targetItemType, targetItemId, comment } = req.body;

    if (!targetId || !['LIKE', 'PASS'].includes(action)) {
      return res
        .status(400)
        .json({ message: 'targetId and valid action (LIKE or PASS) are required.' });
    }

    if (targetId === myId) {
      return res.status(400).json({ message: 'You cannot interact with yourself.' });
    }

    if (action === 'PASS') {
      await Interaction.findOneAndUpdate(
        { actorId: myId, targetId },
        { $set: { action: 'PASS', status: 'DISMISSED', comment: '' } },
        { upsert: true, new: true }
      );

      await Interaction.updateOne(
        { actorId: targetId, targetId: myId, action: 'LIKE', status: 'PENDING' },
        { $set: { status: 'DISMISSED' } }
      );

      return res.status(200).json({ matched: false });
    }

    const myInteraction = await Interaction.findOneAndUpdate(
      { actorId: myId, targetId },
      {
        $set: {
          action: 'LIKE',
          targetItemType: targetItemType || 'PROFILE',
          targetItemId: targetItemId || undefined,
          comment: comment?.trim()?.slice(0, 300) || '',
          status: 'PENDING',
        },
      },
      { upsert: true, new: true }
    );

    const reverseLike = await Interaction.findOne({
      actorId: targetId,
      targetId: myId,
      action: 'LIKE',
      status: 'PENDING',
    });

    if (!reverseLike) {
      return res.status(200).json({ matched: false });
    }

    await Interaction.updateMany(
      { _id: { $in: [myInteraction._id, reverseLike._id] } },
      { $set: { status: 'MATCHED' } }
    );

    const sortedUsers = [myId, targetId].sort();
    let match = await Match.findOne({ users: sortedUsers });

    if (!match) {
      const contextInteraction = reverseLike.comment ? reverseLike : myInteraction;
      const contextRecipientProfile = await Profile.findOne({
        userId: contextInteraction.targetId,
      }).lean();

      const snapshot = getItemSnapshot(
        contextRecipientProfile,
        contextInteraction.targetItemType,
        contextInteraction.targetItemId
      );

      match = await Match.create({
        users: sortedUsers,
        originPromptOrMedia: {
          itemType: snapshot?.itemType || contextInteraction.targetItemType || 'PROFILE',
          snapshotText: snapshot?.snapshotText || '',
          openingComment: contextInteraction.comment || '',
        },
        lastMessageAt: new Date(),
      });
    }

    return res.status(200).json({
      matched: true,
      matchId: match._id,
      match,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/interactions/undo - Undo the most recent PASS (free)
export const undoLastPass = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const lastPass = await Interaction.findOneAndDelete(
      { actorId: myId, action: 'PASS' },
      { sort: { createdAt: -1 } }
    );

    if (!lastPass) {
      return res.status(404).json({ message: 'No recent pass to undo.' });
    }

    const profile = await Profile.findOne({ userId: lastPass.targetId })
      .select('-emailHash -preferences -feedFilters')
      .lean();

    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
};

// GET /api/likes-you?sort=recent|nearby|active - Get all unblurred incoming PENDING likes
export const getLikesYou = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const sortBy = req.query.sort || 'recent';

    const myProfile = await Profile.findOne({ userId: myId }).lean();
    const incomingLikes = await Interaction.find({
      targetId: myId,
      action: 'LIKE',
      status: 'PENDING',
    })
      .sort({ createdAt: -1 })
      .lean();

    if (incomingLikes.length === 0) {
      return res.status(200).json({ likes: [] });
    }

    const actorIds = incomingLikes.map((like) => like.actorId);
    const senderProfiles = await Profile.find({ userId: { $in: actorIds } })
      .select('-emailHash -preferences -feedFilters')
      .lean();

    const profileByUserId = new Map(senderProfiles.map((p) => [p.userId, p]));

    const likes = incomingLikes
      .map((like) => {
        const sender = profileByUserId.get(like.actorId);
        if (!sender) return null;

        const likedItem = getItemSnapshot(
          myProfile,
          like.targetItemType,
          like.targetItemId
        );

        const distanceKm = distanceKmBetween(
          myProfile?.location?.coordinates,
          sender.location?.coordinates
        );

        return {
          _id: like._id,
          createdAt: like.createdAt,
          comment: like.comment || '',
          targetItemType: like.targetItemType,
          likedItem,
          distanceKm:
            distanceKm < Number.MAX_SAFE_INTEGER ? Math.round(distanceKm) : null,
          sender,
        };
      })
      .filter(Boolean);

    if (sortBy === 'active') {
      likes.sort(
        (a, b) => new Date(b.sender.lastActiveAt) - new Date(a.sender.lastActiveAt)
      );
    } else if (sortBy === 'nearby') {
      likes.sort(
        (a, b) =>
          (a.distanceKm ?? Number.MAX_SAFE_INTEGER) -
          (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
      );
    }

    res.status(200).json({ likes });
  } catch (error) {
    next(error);
  }
};

// POST /api/likes-you/:id/dismiss - Dismiss an incoming PENDING like
export const dismissIncomingLike = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { id } = req.params;

    const like = await Interaction.findOneAndUpdate(
      { _id: id, targetId: myId, action: 'LIKE', status: 'PENDING' },
      { $set: { status: 'DISMISSED' } },
      { new: true }
    );

    if (!like) {
      return res.status(404).json({ message: 'Incoming like not found.' });
    }

    // Also record a PASS so the dismissed person doesn't immediately reappear in Discover
    await Interaction.findOneAndUpdate(
      { actorId: myId, targetId: like.actorId },
      { $set: { action: 'PASS', status: 'DISMISSED', comment: '' } },
      { upsert: true }
    );

    res.status(200).json({ dismissed: true, id: like._id });
  } catch (error) {
    next(error);
  }
};
