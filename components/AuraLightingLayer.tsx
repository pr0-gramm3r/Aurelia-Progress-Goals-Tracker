'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';

const ROUTE_AURAS: Record<
  string,
  { primary: string; secondary: string; tertiary: string }
> = {
  '/': {
    primary: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 68%)',
    secondary: 'radial-gradient(circle, rgba(139,92,246,0.20) 0%, rgba(139,92,246,0) 70%)',
    tertiary: 'radial-gradient(circle, rgba(20,184,166,0.16) 0%, rgba(20,184,166,0) 68%)',
  },
  '/todos': {
    primary: 'radial-gradient(circle, rgba(20,184,166,0.22) 0%, rgba(20,184,166,0) 68%)',
    secondary: 'radial-gradient(circle, rgba(59,130,246,0.18) 0%, rgba(59,130,246,0) 70%)',
    tertiary: 'radial-gradient(circle, rgba(99,102,241,0.16) 0%, rgba(99,102,241,0) 68%)',
  },
  '/targets': {
    primary: 'radial-gradient(circle, rgba(99,102,241,0.24) 0%, rgba(99,102,241,0) 68%)',
    secondary: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(56,189,248,0) 70%)',
    tertiary: 'radial-gradient(circle, rgba(245,158,11,0.13) 0%, rgba(245,158,11,0) 68%)',
  },
  '/notes': {
    primary: 'radial-gradient(circle, rgba(168,85,247,0.21) 0%, rgba(168,85,247,0) 68%)',
    secondary: 'radial-gradient(circle, rgba(59,130,246,0.17) 0%, rgba(59,130,246,0) 70%)',
    tertiary: 'radial-gradient(circle, rgba(45,212,191,0.14) 0%, rgba(45,212,191,0) 68%)',
  },
};

export default function AuraLightingLayer() {
  const pathname = usePathname();
  const aura = ROUTE_AURAS[pathname] ?? ROUTE_AURAS['/'];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <motion.div
        animate={{
          x: [0, 28, -12, 0],
          y: [0, -18, 16, 0],
          scale: [1, 1.06, 0.96, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-40 -left-24 h-[620px] w-[620px] rounded-full opacity-90"
        style={{ background: aura.primary }}
      />
      <motion.div
        animate={{
          x: [0, -32, 18, 0],
          y: [0, 24, -18, 0],
          scale: [1, 0.94, 1.08, 1],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[22%] -right-36 h-[680px] w-[680px] rounded-full opacity-85"
        style={{ background: aura.secondary }}
      />
      <motion.div
        animate={{
          x: [0, 24, -20, 0],
          y: [0, -24, 14, 0],
        }}
        transition={{
          duration: 32,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -bottom-48 left-[28%] h-[580px] w-[580px] rounded-full opacity-80"
        style={{ background: aura.tertiary }}
      />
    </div>
  );
}
