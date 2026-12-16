import localFont from "next/font/local";

export const firaCode = localFont({
  src: "./FiraCode-VariableFont_wght.ttf",
  weight: "300 700",
  style: "normal",
  variable: "--font-fira-code",
  display: "swap",
});
