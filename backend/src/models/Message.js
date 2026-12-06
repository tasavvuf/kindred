import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    senderId: { type: String, required: true },
    text: { type: String, required: true },
    readAt: Date,
  },
  { timestamps: true }
);

const Message = mongoose.model('Message', messageSchema);

export default Message;
