"use client";

import useMediaQuery from "@/hooks/useMediaQuery";

const MOBILE_QUERY = "(max-width: 767.98px)";

export default function DesktopOnly({ children }) {
  const mobile = useMediaQuery(MOBILE_QUERY);
  return mobile ? null : children;
}
