import { motion } from 'motion/react';
import { SPRING_SMOOTH } from '../lib/motion';

export default function SplashScreen({ message = 'Loading...' }) {
  return (
    <div className="h-[100dvh] w-full bg-[#FFFFFF] flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={SPRING_SMOOTH}
        className="flex flex-col items-center"
      >
        <img
          src="/assets/logo-monogram.png"
          alt="Kindred"
          className="w-24 h-24 object-contain mix-blend-multiply"
        />
        <p className="mt-4 font-serif text-[20px] text-[#1A1A1A] tracking-[-0.01em]">
          Kindred
        </p>
        <p className="mt-1 text-[13px] text-[#8A8A8A]">{message}</p>
      </motion.div>
    </div>
  );
}
