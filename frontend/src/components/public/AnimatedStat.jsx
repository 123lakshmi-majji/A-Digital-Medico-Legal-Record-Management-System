import { useEffect, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

const AnimatedStat = ({ value, label }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const numeric = Number.parseInt(value.replace(/[^0-9]/g, ''), 10);
  const [count, setCount] = useState(value === 'Instant' ? 'Instant' : '0');

  useEffect(() => {
    if (!inView || Number.isNaN(numeric)) return;
    let frame;
    const start = performance.now();
    const duration = 1100;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const current = Math.floor(progress * numeric);
      if (value.includes('%')) setCount(`${current / 10}%`);
      else if (value.includes('+')) setCount(`${current.toLocaleString()}+`);
      else setCount(String(current));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setCount(value);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, numeric, value]);

  return (
    <motion.div
      ref={ref}
      whileHover={{ y: -6 }}
      className="rounded-lg border border-slate-200 bg-white/80 p-6 shadow-lg shadow-slate-950/5 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <div className="text-3xl font-bold text-blue-700 dark:text-cyan-300">{count}</div>
      <div className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{label}</div>
    </motion.div>
  );
};

export default AnimatedStat;
