import { useEffect, useRef } from "react";
import { animate } from "animejs";

export function KasavuDivider({ label = "കേരളം · KERALA BANQUET OPS" }) {
  const containerRef = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const paths = el.querySelectorAll(".kasavu-stroke");
    paths.forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 1200;
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          animate(paths, {
            strokeDashoffset: 0,
            duration: 950,
            ease: "outCubic",
          });
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        padding: "28px 0",
        display: "flex",
        alignItems: "center",
        gap: "16px",
      }}
    >
      <svg
        viewBox="0 0 420 20"
        fill="none"
        style={{ flex: 1, height: "16px", minWidth: "60px" }}
        preserveAspectRatio="none"
      >
        <path
          className="kasavu-stroke"
          d="M0 6 H420"
          stroke="#C69320"
          strokeWidth="1.25"
        />
        <path
          className="kasavu-stroke"
          d="M0 10 L10 14 L20 10 L30 14 L40 10 L50 14 L60 10 L70 14 L80 10 L90 14 L100 10 L110 14 L120 10 L130 14 L140 10 L150 14 L160 10 L170 14 L180 10 L190 14 L200 10 L210 14 L220 10 L230 14 L240 10 L250 14 L260 10 L270 14 L280 10 L290 14 L300 10 L310 14 L320 10 L330 14 L340 10 L350 14 L360 10 L370 14 L380 10 L390 14 L400 10 L410 14 L420 10"
          stroke="#C69320"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <path
          className="kasavu-stroke"
          d="M0 17 H420"
          stroke="#143D29"
          strokeWidth="1"
          strokeOpacity="0.35"
        />
      </svg>

      <span
        className="mono"
        style={{
          fontSize: "0.72rem",
          letterSpacing: "0.08em",
          color: "var(--gold-kasavu)",
          fontWeight: 600,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>

      <svg
        viewBox="0 0 420 20"
        fill="none"
        style={{ flex: 1, height: "16px", minWidth: "60px" }}
        preserveAspectRatio="none"
      >
        <path
          className="kasavu-stroke"
          d="M0 6 H420"
          stroke="#C69320"
          strokeWidth="1.25"
        />
        <path
          className="kasavu-stroke"
          d="M0 10 L10 14 L20 10 L30 14 L40 10 L50 14 L60 10 L70 14 L80 10 L90 14 L100 10 L110 14 L120 10 L130 14 L140 10 L150 14 L160 10 L170 14 L180 10 L190 14 L200 10 L210 14 L220 10 L230 14 L240 10 L250 14 L260 10 L270 14 L280 10 L290 14 L300 10 L310 14 L320 10 L330 14 L340 10 L350 14 L360 10 L370 14 L380 10 L390 14 L400 10 L410 14 L420 10"
          stroke="#C69320"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <path
          className="kasavu-stroke"
          d="M0 17 H420"
          stroke="#143D29"
          strokeWidth="1"
          strokeOpacity="0.35"
        />
      </svg>
    </div>
  );
}
