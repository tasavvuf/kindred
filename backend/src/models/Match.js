import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    users: [{ type: String, required: true }], // Always stored sorted: [userA, userB]
    originPromptOrMedia: {
      itemType: String,
      snapshotText: String, // e.g. The prompt question or image URL they liked
      openingComment: String,
    },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

matchSchema.index({ users: 1 });

const Match = mongoose.model('Match', matchSchema);

export default Match;
