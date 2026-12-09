"use client";

import {useSyncExternalStore} from "react";
import {getVisitor, subscribeVisitor} from "@/webgl/sceneStatus";

export default function useVisitor() {
  return useSyncExternalStore(subscribeVisitor, getVisitor, () => null);
}
