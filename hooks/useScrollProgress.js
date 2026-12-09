"use client";

import {useLayoutEffect, useRef} from 'react';

export default function useScrollProgress(onChange) {
  const progress = useRef(0);

  useLayoutEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
      onChange?.(progress.current);
    };

    update();
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    const pageSize = new ResizeObserver(update);
    pageSize.observe(document.body);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      pageSize.disconnect();
    };
  }, [onChange]);

  return progress;
}
