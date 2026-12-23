"use client";

import {useEffect} from "react";
import {usePathname, useRouter} from "next/navigation";
import {markPageShown} from "@/lib/pageEdges";
import {setPageTransitioner} from "@/lib/pageTransition";
import {attachTransitions, neighborOf, transitioner} from "./transitionController";

export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const detach = attachTransitions(router);
    setPageTransitioner(transitioner);
    return () => {
      detach();
      setPageTransitioner(null);
    };
  }, [router]);

  useEffect(() => {
    markPageShown(pathname);
    for(const direction of [1, -1]) {
      const path = neighborOf(pathname, direction);
      if(path) router.prefetch(path);
    }
  }, [router, pathname]);

  return null;
}
