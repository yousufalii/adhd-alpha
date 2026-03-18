import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

export default function PointsAnimation({ points, trigger, onComplete }) {
  useEffect(() => {
    if (trigger && points > 0) {
      // Fire confetti
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#8b5cf6', '#ec4899', '#f59e0b']
      });

      // Auto-complete after animation
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [trigger, points]);

  return (
    <AnimatePresence>
      {trigger && points > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: 1, y: -100, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
        >
          <div className="bg-gradient-to-br from-violet-500 to-purple-600 text-white px-8 py-4 rounded-full shadow-2xl text-2xl font-bold">
            +{points} Points! 🌟
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}