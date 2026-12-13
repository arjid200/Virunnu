import { useEffect, useRef } from "react";
import { createScope } from "animejs";

/**
 * Clean Anime.js v4 createScope wrapper with automatic revert cleanup.
 */
export function useAnimeScope(setupFn, deps = []) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!rootRef.current) return undefined;
    const scope = createScope({ root: rootRef.current }).add(setupFn);
    return () => {
      scope.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return rootRef;
}
