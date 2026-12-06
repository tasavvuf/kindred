import { AnimatePresence, motion } from 'motion/react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../lib/motion';

export default function MatchCelebrationModal({ matchInfo, onClose, onGoToChat }) {
  return (
    <AnimatePresence>
      {matchInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={SPRING_BOUNCY}
            className="w-full max-w-[380px] bg-[#FFFFFF] rounded-[20px] border border-[#EAE7E2] p-7 text-center"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#67295F]">
              Matched
            </p>
            <h2 className="font-serif text-[30px] font-semibold leading-[1.2] text-[#1A1A1A] mt-2">
              It&apos;s a match with {matchInfo.name}
            </h2>

            {matchInfo.photoUrl && (
              <div className="w-24 h-24 rounded-full overflow-hidden border border-[#EAE7E2] mx-auto my-5">
                <img
                  src={matchInfo.photoUrl}
                  alt={matchInfo.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <p className="text-[14px] text-[#525252] mb-6">
              You both liked each other. Start the conversation while the moment is fresh.
            </p>

            <div className="space-y-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => onGoToChat(matchInfo.matchId)}
                className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Send a message
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={onClose}
                className="w-full py-2 text-[14px] font-medium text-[#8A8A8A] hover:text-[#1A1A1A] cursor-pointer"
              >
                Keep browsing
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
