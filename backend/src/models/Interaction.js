import mongoose from 'mongoose';

const interactionSchema = new mongoose.Schema(
  {
    actorId: { type: String, required: true }, // Who sent the like/pass
    targetId: { type: String, required: true }, // Who received it
    action: { type: String, enum: ['LIKE', 'PASS'], required: true },

    // Which specific photo, prompt, or voice prompt they liked
    targetItemType: {
      type: String,
      enum: ['MEDIA', 'PROMPT', 'VOICE_PROMPT', 'PROFILE'],
    },
    targetItemId: { type: mongoose.Schema.Types.ObjectId },
    comment: { type: String, maxlength: 300 }, // Opening message attached to the like

    status: {
      type: String,
      enum: ['PENDING', 'MATCHED', 'DISMISSED'],
      default: 'PENDING',
    },
  },
  { timestamps: true }
);

// Prevents liking/passing the same person twice & makes "Likes You" tab instant
interactionSchema.index({ actorId: 1, targetId: 1 }, { unique: true });
interactionSchema.index({ targetId: 1, action: 1, status: 1, createdAt: -1 });

const Interaction = mongoose.model('Interaction', interactionSchema);

export default Interaction;
