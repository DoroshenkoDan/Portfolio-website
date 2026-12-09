"use client";

import {useEffect} from "react";
import {zoneLocation} from "@/lib/visitorZone";
import {setVisitor} from "@/webgl/sceneStatus";

export default function VisitorBridge({ location }) {
  useEffect(() => {
    setVisitor(location ?? zoneLocation());
  }, [location]);

  return null;
}
