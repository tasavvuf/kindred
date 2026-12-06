import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { SPRING_BOUNCY, SPRING_SNAPPY, SPRING_SMOOTH } from '../lib/motion';

const SLIDES = [
  {
    title: 'Most Compatible',
    subtitle:
      'Every day we highlight someone who closely aligns with your intentions, values, and preferences.',
  },
  {
    title: 'Always Free, Never Gated',
    subtitle:
      'Your dealbreakers, preferences, and daily picks stay 100% free — no paywalls or hidden boosts.',
  },
  {
    title: 'Start With Meaning',
    subtitle:
      'Like a specific prompt or photo and add an opening note so your first hello feels natural.',
  },
];

export default function MostCompatibleModal({ open, onClose }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgError, setImgError] = useState(false);

  const slide = SLIDES[slideIdx];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={SPRING_SMOOTH}
            className="w-full max-w-[380px] bg-[#FFFFFF] rounded-[20px] border border-[#EAE7E2] p-7 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full h-44 flex items-center justify-center mb-4">
              {!imgError ? (
                <img
                  src="/assets/illus-most-compatible.png"
                  alt="Most Compatible editorial illustration"
                  onError={() => setImgError(true)}
                  className="max-h-40 w-auto object-contain mix-blend-multiply"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[#F3EDF5] flex items-center justify-center text-[#67295F]">
                  <Sparkles className="w-8 h-8" strokeWidth={1.75} />
                </div>
              )}
            </div>

            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SMOOTH}
            >
              <h2 className="font-serif text-[28px] font-semibold leading-[1.2] tracking-[-0.015em] text-[#1A1A1A]">
                {slide.title}
              </h2>
              <p className="text-[14px] leading-[1.5] text-[#525252] mt-2.5">
                {slide.subtitle}
              </p>
            </motion.div>

            {/* Pagination dots */}
            <div className="flex items-center justify-center gap-2 my-6">
              {SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-5 bg-[#67295F]' : 'w-2 bg-[#D8D4CE]'
                  }`}
                />
              ))}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                if (slideIdx < SLIDES.length - 1) {
                  setSlideIdx((i) => i + 1);
                } else {
                  setSlideIdx(0);
                  onClose();
                }
              }}
              className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer"
            >
              {slideIdx < SLIDES.length - 1 ? 'Next' : 'OK, got it'}
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CuratedStandoutsTab({ onOpenCompatibleModal, onOpenDiscover }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="max-w-[460px] mx-auto px-4 pt-6 pb-28">
      <h1 className="font-serif text-[30px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#1A1A1A]">
        Standouts &amp; Compatibility
      </h1>
      <p className="text-[14px] text-[#525252] mt-1.5">
        Thoughtful picks tailored around your intentions and dealbreakers.
      </p>

      <div className="mt-6 bg-[#FFFFFF] rounded-[16px] border border-[#EAE7E2] p-6 text-center">
        <div className="h-44 flex items-center justify-center mb-3">
          {!imgError ? (
            <img
              src="/assets/illus-most-compatible.png"
              alt="Most Compatible"
              onError={() => setImgError(true)}
              className="max-h-40 w-auto object-contain mix-blend-multiply"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#F3EDF5] flex items-center justify-center text-[#67295F]">
              <Sparkles className="w-7 h-7" strokeWidth={1.75} />
            </div>
          )}
        </div>

        <span className="inline-block px-3 py-1 rounded-full bg-[#F3EDF5] text-[#67295F] text-[12px] font-semibold">
          Daily Compatibility
        </span>
        <h2 className="font-serif text-[24px] font-semibold text-[#1A1A1A] mt-3">
          Ranked by what matters to you
        </h2>
        <p className="text-[14px] text-[#525252] mt-2 leading-[1.5]">
          Your Discover feed prioritizes people who share your soft preferences and strictly respects every dealbreaker.
        </p>

        <div className="mt-6 space-y-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BOUNCY}
            onClick={onOpenDiscover}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold cursor-pointer"
          >
            Browse Compatible Profiles
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={onOpenCompatibleModal}
            className="w-full h-[44px] rounded-full border border-[#EAE7E2] bg-[#FFFFFF] text-[#1A1A1A] text-[14px] font-semibold cursor-pointer"
          >
            How Compatibility Works
          </motion.button>
        </div>
      </div>
    </div>
  );
}
