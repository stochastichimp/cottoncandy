/* The four short loops of the README: each piece bare in its tile, at rest until record.mjs works it by hand. */
import { useState } from "react";
import { DaylightSwitch } from "../../components/mu/daylight-switch/DaylightSwitch";
import { HoldButton } from "../../components/mu/hold-button/HoldButton";
import { Metronome } from "../../components/mu/metronome/Metronome";
import { PlasmaSlider } from "../../components/mu/plasma-slider/PlasmaSlider";

function Daylight() {
  const [day, setDay] = useState(false);
  return <DaylightSwitch checked={day} onCheckedChange={setDay} size={112} label="Light mode" />;
}
function Plasma() {
  const [limit, setLimit] = useState(80);
  return (
    <div className="w-[340px]">
      <p className="mb-4 flex items-baseline justify-between text-[14px] leading-5 text-muted-foreground">
        Charge limit
        <span className="text-[28px] font-medium leading-8 text-foreground tabular-nums">{limit}%</span>
      </p>
      <PlasmaSlider label="Charge limit" value={limit} onValueChange={setLimit} format="{value}%" scale={[0, 25, 50, 75, 100]} />
    </div>
  );
}
export const LOOPS_DRAW: Record<string, React.ReactNode> = {
  "daylight-switch": <Daylight />,
  "hold-button": (
    <div className="w-[320px]">
      <HoldButton tone="success" className="w-full" onConfirm={() => new Promise((done) => setTimeout(done, 500))} labels={{ busy: "Sending…", done: "Sent" }}>
        Hold to send
      </HoldButton>
    </div>
  ),
  metronome: <Metronome defaultBpm={100} sound="none" />,
  "plasma-slider": <Plasma />,
};
