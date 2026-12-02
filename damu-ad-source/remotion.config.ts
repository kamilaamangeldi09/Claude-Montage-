/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";
import fs from "fs";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// H.264 / MP4, high quality, web-friendly
Config.setCodec("h264");
Config.setCrf(16);
Config.setPixelFormat("yuv420p");
Config.setX264Preset("slow");

// WebGL for the Three.js scenes (software GL works without a GPU)
Config.setChromiumOpenGlRenderer("angle");

// Remotion normally downloads its own Chrome Headless Shell.
// In environments where that download host is blocked, point to a local
// Chrome Headless Shell instead (set REMOTION_BROWSER to override).
const localBrowser =
  process.env.REMOTION_BROWSER ??
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(localBrowser)) {
  Config.setBrowserExecutable(localBrowser);
}
