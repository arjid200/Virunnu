import { useEffect, useRef, useState } from "react";
import { animate } from "animejs";

export function AnimatedCounter({ value = 0, prefix = "", suffix = "", duration = 650 }) {
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef({ val: 0 });

  useEffect(() => {
    const target = Number(value) || 0;
    const anim = animate(currentRef.current, {
      val: target,
      duration,
      ease: "outExpo",
      onUpdate: () => {
        setDisplayValue(Math.round(currentRef.current.val));
      },
    });
    return () => {
      anim.pause();
    };
  }, [value, duration]);

  return (
    <span className="mono">
      {prefix}
      {displayValue.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}
