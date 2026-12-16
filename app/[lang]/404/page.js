import {lang} from "next/root-params";
import {notFound} from "next/navigation";
import {errorTexts} from "@/data/errors";

export const instant = false;

export async function generateMetadata() {
  return {title: errorTexts[await lang()]?.title};
}

export default function NotFoundRoute() {
  notFound();
}
