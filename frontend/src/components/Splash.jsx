import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './Splash.css';

const TITLE = "GRIDSENSE";

export default function Splash({ onComplete }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onComplete, 800); // Wait for curtain animation
    }, 3500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          className="splash-overlay"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.8, ease: [0.77, 0, 0.175, 1] }}
        >
          <div className="splash-content">
            <div className="splash-title">
              {TITLE.split('').map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
                >
                  {char}
                </motion.span>
              ))}
            </div>
            <motion.p 
              className="splash-tagline"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 1 }}
            >
              Real-time renewable energy intelligence
            </motion.p>
          </div>
          
          <button className="splash-skip" onClick={() => setIsVisible(false)}>
            SKIP
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
