import { AbsoluteFill, Img, staticFile } from "remotion";
import { SANS, SCRIPT, INK, ACCENT } from "./fonts";

export const StyleTest: React.FC = () => (
  <AbsoluteFill>
    <Img src={staticFile("bg/background.jpg")} style={{ width: 1080, height: 1920 }} />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 300 }}>
      <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: 44, color: INK, letterSpacing: -0.5 }}>
        Әр күні біз үйренетін
      </div>
      <div style={{ fontFamily: SCRIPT, fontSize: 120, color: ACCENT, marginTop: -18, lineHeight: 1 }}>
        маңызды
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 150, color: INK, letterSpacing: -7, marginTop: -40, lineHeight: 1 }}>
        ҚАДАМДАР<span style={{ color: ACCENT }}>.</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 300, fontSize: 40, color: INK, marginTop: 40 }}>
        Ә І Ң Ғ Ү Ұ Қ Ө Һ — ә і ң ғ ү ұ қ ө һ
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 64, color: INK, marginTop: 10, letterSpacing: -2 }}>
        ӘІҢҒҮҰҚӨҺ әіңғүұқөһ
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);
