"use client";

import {useLayoutEffect} from "react";
import {usePathname} from "next/navigation";
import {registerPageEdges} from "@/lib/pageEdges";

export default function usePageEdges(edges) {
  const pathname = usePathname();
  useLayoutEffect(() => registerPageEdges(pathname, edges), [pathname, edges]);
}
