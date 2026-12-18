"use client";

import {useLayoutEffect} from "react";
import {usePathname} from "next/navigation";
import {stripLocale} from "@/lib/i18n/config";

const PROGRESS_ROUTES = ["/"];

export default function HeaderDock({ children, className }) {
  const compact = !PROGRESS_ROUTES.includes(stripLocale(usePathname()));

  useLayoutEffect(() => {
    const root = document.documentElement;
    if(compact) root.dataset.dock = "compact";
    else delete root.dataset.dock;
  }, [compact]);

  return (
    <div data-compact={compact ? "" : undefined} data-intro-hide="" className={className}>
      {children}
    </div>
  );
}
