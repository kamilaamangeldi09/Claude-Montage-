import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { easeIn, easeOut } from "./lib/anim";
import { S1Hook } from "./scenes/S1Hook";
import { S2Claude } from "./scenes/S2Claude";
import { S3Timeline } from "./scenes/S3Timeline";
import { S4Subtitles } from "./scenes/S4Subtitles";
import { S5Music, S5_START } from "./scenes/S5Music";
import { S6Workflow } from "./scenes/S6Workflow";
import { S7Question, S7_START } from "./scenes/S7Question";
import { S8Cta, S8_START } from "./scenes/S8Cta";
import { C, CUES } from "./theme";

const sc = CUES.scenes;

/** 3D card-flip between two scenes (used once: Music -> Workflow). */
const Flip: React.FC<{
  from: number;
  start: number;
  end: number;
  dir: "out" | "in";
  children: React.ReactNode;
}> = ({ from, start, end, dir, children }) => {
  const g = useCurrentFrame() + from;
  const p = interpolate(g, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: dir === "out" ? easeIn : easeOut,
  });
  const angle = dir === "out" ? p * 90 : (1 - p) * -90;
  const scale = dir === "out" ? 1 - p * 0.12 : 0.88 + p * 0.12;
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <AbsoluteFill
        style={{
          transform: `rotateY(${angle}deg) scale(${scale})`,
          transformOrigin: dir === "out" ? "0% 50%" : "100% 50%",
          backfaceVisibility: "hidden",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const DamuAd: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.graphite }}>
      <Sequence name="01 Hook — delete CapCut" from={sc.hook[0]} durationInFrames={92}>
        <S1Hook />
      </Sequence>
      <Sequence name="02 Claude 3D + interface" from={sc.claude[0]} durationInFrames={152}>
        <S2Claude />
      </Sequence>
      <Sequence name="03 Auto-cut timeline" from={sc.timeline[0]} durationInFrames={92}>
        <S3Timeline />
      </Sequence>
      <Sequence name="04 Auto subtitles" from={sc.subtitles[0]} durationInFrames={92}>
        <S4Subtitles />
      </Sequence>
      <Sequence name="05 Music / Effect / Animation" from={S5_START} durationInFrames={sc.music[1] - S5_START + 2}>
        <Flip from={S5_START} start={CUES.music.flipOut} end={sc.music[1]} dir="out">
          <S5Music />
        </Flip>
      </Sequence>
      <Sequence name="06 Workflow in Claude" from={sc.workflow[0]} durationInFrames={sc.workflow[1] - sc.workflow[0] + 6}>
        <Flip from={sc.workflow[0]} start={sc.workflow[0]} end={sc.workflow[0] + 8} dir="in">
          <S6Workflow />
        </Flip>
      </Sequence>
      <Sequence name="07 Question (red)" from={S7_START} durationInFrames={S8_START - S7_START + 2}>
        <S7Question />
      </Sequence>
      <Sequence name="08 CTA + DAMU AI" from={S8_START} durationInFrames={CUES.durationInFrames - S8_START}>
        <S8Cta />
      </Sequence>
      <Audio src={staticFile("audio/soundtrack.wav")} />
    </AbsoluteFill>
  );
};
