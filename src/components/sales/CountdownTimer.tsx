import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface Props {
  hours?: number;
}

export default function CountdownTimer({ hours = 24 }: Props) {
  const [endTime] = useState(() => Date.now() + hours * 60 * 60 * 1000);
  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, endTime - Date.now());
      setTimeLeft({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  const blocks = [
    { label: "Hours", value: timeLeft.h },
    { label: "Minutes", value: timeLeft.m },
    { label: "Seconds", value: timeLeft.s },
  ];

  return (
    <div className="flex justify-center gap-3">
      {blocks.map((b, i) => (
        <motion.div key={b.label} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.1, type: "spring" }}
          className="flex flex-col items-center">
          <div className="bg-primary text-primary-foreground font-bold text-2xl md:text-3xl w-16 h-16 md:w-20 md:h-20 rounded-xl flex items-center justify-center shadow-lg">
            {String(b.value).padStart(2, "0")}
          </div>
          <span className="text-xs text-muted-foreground mt-1">{b.label}</span>
        </motion.div>
      ))}
    </div>
  );
}
