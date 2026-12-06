export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 32,
  mass: 0.75,
};

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const SPRING_BOUNCY = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 18,
};
