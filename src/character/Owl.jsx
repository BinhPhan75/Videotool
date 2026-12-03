// Dùng trong Remotion: <Owl pose="thinking" mouthOpen={speaking} blink={isBlinkFrame} />
import { owlSvg } from "./owl.js";
export const Owl = ({ size = 400, ...props }) => (
  <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: owlSvg(props) }} />
);
