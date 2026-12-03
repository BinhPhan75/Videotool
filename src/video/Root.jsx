import { Composition } from "remotion";
import { Story } from "./Story.jsx";

const demo = { narration: "Chào các bạn, mình là Cú Khoa Học!", pose: "excited", on_screen_text: "Xin chào!", theme: "sky", owl_side: "left", visual: { type: "icons", items: ["🦉", "🔬"] }, frames: 90 };

export const Root = () => (
  <Composition
    id="Story" component={Story} width={1080} height={1920} fps={30}
    durationInFrames={90}
    defaultProps={{ scenes: [demo], totalFrames: 90, width: 1080, height: 1920 }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(30, props.totalFrames), width: props.width || 1080, height: props.height || 1920 })}
  />
);
