import {headers} from "next/headers";
import VisitorBridge from "./VisitorBridge";

const number = (value) => {
  if(value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export default async function VisitorLocation() {
  const list = await headers();
  const lat = number(list.get("x-vercel-ip-latitude"));
  const lon = number(list.get("x-vercel-ip-longitude"));
  const location = lat !== null && lon !== null
    ? {lat, lon, country: list.get("x-vercel-ip-country"), source: "ip"}
    : null;

  return <VisitorBridge location={location} />;
}
