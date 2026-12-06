import { useEffect, useState } from 'react';
import { animate } from 'motion/react';

export default function AnimatedCounter({
  value,
  suffix = '',
  className = ''
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(display, value, {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest))
    });
    return () => controls.stop();
  }, [value]);

  return (
    <span className={className}>
      {display}
      {suffix}
    </span>
  );
}

