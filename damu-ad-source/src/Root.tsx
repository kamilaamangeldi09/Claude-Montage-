import { loadFonts } from "./lib/fonts";
import { Composition, Folder } from "remotion";
import { DamuAd } from "./DamuAd";
import { CUES } from "./theme";
import { S1Hook } from "./scenes/S1Hook";

loadFonts();

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DamuTargetPremium"
        component={DamuAd}
        durationInFrames={CUES.durationInFrames}
        fps={CUES.fps}
        width={1080}
        height={1920}
      />
      <Folder name="Scenes">
        <Composition id="S1-Hook" component={S1Hook} durationInFrames={90} fps={30} width={1080} height={1920} />
      </Folder>
    </>
  );
};
