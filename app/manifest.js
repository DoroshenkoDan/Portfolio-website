import {SITE_NAME} from "@/lib/site";

const THEME = "#08080b";

export default function manifest() {
  return {
    name: `${SITE_NAME} — Daniil Doroshenko`,
    short_name: SITE_NAME,
    description: "Frontend & Full-Stack Developer",
    start_url: "/",
    display: "browser",
    background_color: THEME,
    theme_color: THEME,
    icons: [
      {src: "/icon.png", sizes: "192x192", type: "image/png"},
      {src: "/icon-512.png", sizes: "512x512", type: "image/png"},
    ],
  };
}
