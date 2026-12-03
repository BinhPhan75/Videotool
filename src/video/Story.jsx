import { Series } from "remotion";
import { Scene } from "./Scene.jsx";

export const Story = ({ scenes }) => (
  <Series>
    {scenes.map((s, i) => (
      <Series.Sequence key={i} durationInFrames={s.frames}>
        <Scene scene={s} />
      </Series.Sequence>
    ))}
  </Series>
);
