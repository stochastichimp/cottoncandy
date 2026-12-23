/* The four short loops of the README: each piece bare in its tile, at rest until record.mjs works it by hand. */
import { useState } from "react";
import { DaylightSwitch } from "../../components/mu/daylight-switch/DaylightSwitch";
import { HoldButton } from "../../components/mu/hold-button/HoldButton";
import { PlasmaSlider } from "../../components/mu/plasma-slider/PlasmaSlider";
import { UndoToast, toast } from "../../components/mu/undo-toast/UndoToast";

function Daylight() {
  const [day, setDay] = useState(false);
  return <DaylightSwitch checked={day} onCheckedChange={setDay} size={132} label="Light mode" />;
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
const ORDERS = ["Levin Books", "Casa Ruiz"];
function Orders() {
  const [left, setLeft] = useState(ORDERS);
  const pack = () => {
    setLeft(ORDERS.slice(1));
    toast({ message: "Packed 1 order", undo: () => setLeft(ORDERS) });
  };
  return (
    <div className="flex w-[352px] flex-col rounded-[26px] bg-card text-[14px] leading-5 text-card-foreground shadow-[0_0_0_1px_var(--mu-edge)]">
      <header className="flex h-14 items-center justify-between pr-2.5 pl-5 font-medium">
        To pack
        <button type="button" onClick={pack} className="h-9 w-24 rounded-full bg-foreground text-background">
          Packed
        </button>
      </header>
      <ul className="h-24">
        {ORDERS.map((o) => (
          <li key={o} className={`grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${left.includes(o) ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}>
            <span className="mx-5 flex min-h-0 items-center overflow-hidden border-t">
              <span className="flex h-12 items-center">{o}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="px-2.5 pt-1 pb-2.5">
        <UndoToast />
      </div>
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
  "undo-toast": <Orders />,
  "plasma-slider": <Plasma />,
};
