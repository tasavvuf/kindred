import Interaction from '../models/Interaction.js';
import Match from '../models/Match.js';
import Profile from '../models/Profile.js';

// Helper to resolve a readable snapshot of the liked photo or prompt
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
      return res.status(400).json({ message: 'targetId and valid action (LIKE or PASS) are required.' });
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

      // If they had liked us, dismiss that incoming like as well
      await Interaction.updateOne(
        { actorId: targetId, targetId: myId, action: 'LIKE', status: 'PENDING' },
        { $set: { status: 'DISMISSED' } }
      );

      return res.status(200).json({ matched: false });
    }

    // Save or update our LIKE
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

    // Check if target user already has a PENDING LIKE pointing at us
    const reverseLike = await Interaction.findOne({
      actorId: targetId,
      targetId: myId,
      action: 'LIKE',
      status: 'PENDING',
    });

    if (!reverseLike) {
      return res.status(200).json({ matched: false });
    }

    // Mutual match! Update both interactions to MATCHED
    await Interaction.updateMany(
      { _id: { $in: [myInteraction._id, reverseLike._id] } },
      { $set: { status: 'MATCHED' } }
    );

    const sortedUsers = [myId, targetId].sort();
    let match = await Match.findOne({ users: sortedUsers });

    if (!match) {
      // Build opening context from whichever like triggered the conversation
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

// GET /api/likes-you - Get all unblurred incoming PENDING likes
export const getLikesYou = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const sortBy = req.query.sort || 'recent'; // 'recent' | 'active'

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

    let likes = incomingLikes
      .map((like) => {
        const sender = profileByUserId.get(like.actorId);
        if (!sender) return null;

        const likedItem = getItemSnapshot(
          myProfile,
          like.targetItemType,
          like.targetItemId
        );

        return {
          _id: like._id,
          createdAt: like.createdAt,
          comment: like.comment || '',
          targetItemType: like.targetItemType,
          likedItem,
          sender,
        };
      })
      .filter(Boolean);

    if (sortBy === 'active') {
      likes.sort(
        (a, b) => new Date(b.sender.lastActiveAt) - new Date(a.sender.lastActiveAt)
      );
    }

    res.status(200).json({ likes });
  } catch (error) {
    next(error);
  }
};
