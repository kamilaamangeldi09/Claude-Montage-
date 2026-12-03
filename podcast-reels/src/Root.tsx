import { Composition } from "remotion";
import { StyleTest } from "./StyleTest";

export const RemotionRoot: React.FC = () => (
  <Composition id="StyleTest" component={StyleTest} durationInFrames={30} fps={30} width={1080} height={1920} />
);
