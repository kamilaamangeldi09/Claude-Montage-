import "@fontsource/inter/300.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/900.css";
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

loadFont({ family: "KZ Margarita", url: staticFile("fonts/KZMargaritaScript.ttf") });

export const SANS = "Inter, sans-serif";
export const SCRIPT = "'KZ Margarita', cursive";
export const INK = "#171717";
export const ACCENT = "#E87500";
