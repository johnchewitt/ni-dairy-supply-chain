/** Whether the person has asked their device for less movement. */
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
