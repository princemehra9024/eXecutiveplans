import { useRef } from 'react';
import { motion } from 'motion/react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggle() {
  const { theme, toggleTheme, isAnimating } = useTheme();
  const isDark = theme === 'dark';
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleClick = () => {
    if (isAnimating) return;
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      toggleTheme(rect.left + rect.width / 2, rect.top + rect.height / 2);
    } else {
      toggleTheme(window.innerWidth / 2, window.innerHeight / 2);
    }
  };

  return (
    <motion.button
      ref={btnRef}
      onClick={handleClick}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      className="relative w-11 h-11 rounded-full flex items-center justify-center overflow-hidden border border-text/15 bg-text/5 backdrop-blur-md text-text cursor-pointer transition-transform"
      aria-label={isDark ? 'Switch to Daylight Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode (D)' : 'Switch to Dark Mode (D)'}
      style={{ isolation: 'isolate' }}
    >
      {/* Subtle conic hover halo */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: isDark
            ? 'conic-gradient(from 0deg, #fbbf24, #f59e0b, #fbbf24)'
            : 'conic-gradient(from 0deg, #6366f1, #8b5cf6, #6366f1)',
          opacity: 0,
        }}
        whileHover={{ opacity: 0.18, rotate: 360 }}
        transition={{ rotate: { duration: 3, repeat: Infinity, ease: 'linear' } }}
      />

      {/* Synchronous Sun/Moon Icon for Crystal-Clear View Transition Snapshots */}
      <span className="relative z-10 inline-flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-amber-400" />
        ) : (
          <Moon className="w-4 h-4 text-indigo-500" />
        )}
      </span>
    </motion.button>
  );
}
