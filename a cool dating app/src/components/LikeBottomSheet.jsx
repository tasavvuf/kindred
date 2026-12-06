import { useState } from 'react';
import { motion } from 'motion/react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../lib/motion';
import VaulSheet from './VaulSheet';

export default function LikeBottomSheet({ candidate, itemType, item, onCancel, onSend }) {
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSend(comment);
      setComment('');
    } finally {
      setSending(false);
    }
  };

  return (
    <VaulSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={`Like ${candidate?.name || 'profile'}`}
      description="Add an optional opening comment before sending your like."
    >
      <div className="px-6 pb-7 pt-2 overflow-y-auto">
        <p className="text-[13px] font-semibold text-[#8A8A8A] mb-3">
          Like {candidate?.name}&apos;s {itemType === 'PROMPT' ? 'prompt' : 'photo'}
        </p>

        {item &&
          (itemType === 'PROMPT' ? (
            <div className="p-4 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] mb-4">
              <p className="text-[12px] font-semibold text-[#525252]">{item.question}</p>
              <p className="font-serif text-[21px] font-semibold leading-[1.25] text-[#1A1A1A] mt-1.5">
                {item.answer}
              </p>
            </div>
          ) : (
            <div className="mb-4 rounded-[12px] overflow-hidden border border-[#EAE7E2]">
              <img
                src={item.url}
                alt="Liked item"
                className="w-full h-[210px] object-cover"
              />
            </div>
          ))}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            maxLength={300}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment..."
            autoFocus
            className="w-full px-4 py-3 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] focus:border-[#1A1A1A] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#8A8A8A]"
          />

          <motion.button
            type="submit"
            disabled={sending}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_BOUNCY}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {sending ? 'Sending...' : 'Send Like'}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={onCancel}
            className="w-full py-2 text-[14px] font-medium text-[#8A8A8A] hover:text-[#1A1A1A] cursor-pointer"
          >
            Cancel
          </motion.button>
        </form>
      </div>
    </VaulSheet>
  );
}
