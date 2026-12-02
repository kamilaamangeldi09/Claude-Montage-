import { continueRender, delayRender, staticFile } from "remotion";

// Montserrat, split into the same subsets Google Fonts uses.
// cyrillic + cyrillic-ext together cover every Kazakh letter
// (Ә Ғ Қ Ң Ө Ұ Ү Һ І).
const SUBSETS: { name: string; range: string }[] = [
  {
    name: "latin",
    range:
      "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  },
  {
    name: "cyrillic",
    range: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
  },
  {
    name: "cyrillic-ext",
    range: "U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F",
  },
];

const WEIGHTS = [400, 500, 600, 700, 800, 900];

export const FONT_FAMILY = "Montserrat";

let loaded = false;

export const loadFonts = () => {
  if (loaded || typeof document === "undefined") {
    return;
  }
  loaded = true;
  const handle = delayRender("Loading Montserrat");
  const faces: FontFace[] = [];
  for (const w of WEIGHTS) {
    for (const s of SUBSETS) {
      faces.push(
        new FontFace(
          FONT_FAMILY,
          `url(${staticFile(`fonts/montserrat-${s.name}-${w}-normal.woff2`)}) format('woff2')`,
          { weight: String(w), style: "normal", unicodeRange: s.range, display: "block" },
        ),
      );
    }
  }
  Promise.all(
    faces.map((f) =>
      f.load().then((ff) => {
        document.fonts.add(ff);
      }),
    ),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
};
