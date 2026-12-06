import Match from '../models/Match.js';
import Message from '../models/Message.js';
import Profile from '../models/Profile.js';

// GET /api/matches - List all matches for the logged-in user with partner profile & last message
export const getMatches = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const matches = await Match.find({ users: myId })
      .sort({ lastMessageAt: -1 })
      .lean();

    if (matches.length === 0) {
      return res.status(200).json({ matches: [] });
    }

    const partnerIds = matches
      .map((m) => m.users.find((id) => id !== myId))
      .filter(Boolean);

    const profiles = await Profile.find({ userId: { $in: partnerIds } })
      .select('userId name dob media location lastActiveAt')
      .lean();
    const profileMap = new Map(profiles.map((p) => [p.userId, p]));

    const enriched = await Promise.all(
      matches.map(async (match) => {
        const partnerId = match.users.find((id) => id !== myId);
        const lastMessage = await Message.findOne({ matchId: match._id })
          .sort({ createdAt: -1 })
          .lean();
        const unreadCount = await Message.countDocuments({
          matchId: match._id,
          senderId: { $ne: myId },
          readAt: null,
        });

        const badge = !lastMessage
          ? 'START_CHAT'
          : lastMessage.senderId !== myId
            ? 'YOUR_TURN'
            : null;

        return {
          ...match,
          partner: profileMap.get(partnerId) || null,
          lastMessage,
          unreadCount,
          badge,
        };
      })
    );

    res.status(200).json({ matches: enriched });
  } catch (error) {
    next(error);
  }
};

// GET /api/matches/:matchId/messages - Get message history for a match & mark incoming as read
export const getMatchMessages = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { matchId } = req.params;

    const match = await Match.findById(matchId).lean();
    if (!match || !match.users.includes(myId)) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    await Message.updateMany(
      { matchId, senderId: { $ne: myId }, readAt: null },
      { $set: { readAt: new Date() } }
    );

    const messages = await Message.find({ matchId })
      .sort({ createdAt: 1 })
      .lean();

    const partnerId = match.users.find((id) => id !== myId);
    const partner = await Profile.findOne({ userId: partnerId })
      .select('userId name dob media location lastActiveAt')
      .lean();

    res.status(200).json({ match, partner, messages });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/matches/:matchId - Unmatch & remove conversation
export const unmatch = async (req, res, next) => {
  try {
    const myId = req.user.id;
    const { matchId } = req.params;

    const match = await Match.findById(matchId);
    if (!match || !match.users.includes(myId)) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    await Message.deleteMany({ matchId });
    await Match.deleteOne({ _id: matchId });

    res.status(200).json({ unmatched: true });
  } catch (error) {
    next(error);
  }
};
