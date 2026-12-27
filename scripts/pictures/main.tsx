/* ?scene=orders&form=desk|phone&sky=day|night&marks=1 */
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { AgentChats } from "../../examples/AgentChats";
import { CustomersScreen } from "../../examples/CustomersScreen";
import { FirstDays } from "../../examples/FirstDays";
import { OrdersScreen } from "../../examples/OrdersScreen";
import { SettingsScreen } from "../../examples/SettingsScreen";
import { CardDemo } from "./card-demo";
import { LOOPS_DRAW } from "./loops";
import { SCENES } from "./scenes.mjs";
import { ThemePair } from "./theme-pair";
import "./host.css";
import "./pictures.css";

const q = new URLSearchParams(location.search);
const loop = q.get("loop");
const scene = SCENES[q.get("scene") ?? "orders"]!;
const form = q.get("form") === "phone" ? "phone" : "desk";
const DRAW: Record<string, React.ReactNode> = {
  agents: <AgentChats form={form} />,
  orders: <OrdersScreen form={form} mark="/press/cottoncandy-mark-night.svg" face="/people/lucia.avif" />,
  settings: <SettingsScreen form={form} face="/people/lucia.avif" />,
  customers: <CustomersScreen form={form} faces={Object.fromEntries([["levin", "noa"], ["ruiz", "mateo"], ["iyer", "asha"], ["webb", "arthur"], ["chen", "wei"], ["hart", "callum"]].map(([who, face]) => [who, `/people/${face}.avif`]))} />,
  theme: <ThemePair form={form} />,
  pro: (
    <div className="pic-pro">
      <img src={`/.shots/pro-${q.get("sky") === "night" ? "night" : "day"}.png`} alt="" />
      <span>Pro</span>
    </div>
  ),
  social: (
    <div className="pic-social">
      <div className="pic-social-words">
        <img src="/previews/brand/mark-night.svg" alt="" style={{ width: 68, borderRadius: 0, boxShadow: "none" }} />
        <h1>CottonCandy</h1>
        <p>Free React components for apps that people and AI agents use together.</p>
      </div>
      <div className="pic-social-app">
        <OrdersScreen form="desk" mark="/press/cottoncandy-mark-night.svg" face="/people/lucia.avif" />
      </div>
    </div>
  ),
  "first-days": <FirstDays form={form} face="/people/lucia.avif" />,
};

type At = { n: number; x: number; y: number; dark: boolean };
/* the bars and the sidebar are dark by day too, so their numbers are the night's */
const CHROME = '[data-mu-chrome], [data-slot="top-bar-block"], .mu-tab-bar';
/* the numbers sit where each piece really is: a mark whose piece isn't drawn stops the shot */
function Marks() {
  const [at, setAt] = useState<At[]>([]);
  useEffect(() => {
    void document.fonts.ready.then(() =>
      setTimeout(() => {
        const box = document.getElementById("shot")!.getBoundingClientRect();
        const out: At[] = [];
        for (const m of scene.marks) {
          if (m.on && m.on !== form) continue;
          const el = document.querySelector(m.find);
          if (!el) throw new Error(`mark ${m.n}: nothing at ${m.find}`);
          const r = el.getBoundingClientRect();
          const [ax, ay, dx, dy] = (form === "phone" && m.phone) || m.at;
          out.push({ n: m.n, x: r.left - box.left + r.width * ax + dx, y: r.top - box.top + r.height * ay + dy, dark: Boolean(el.closest(CHROME)) });
        }
        setAt(out);
        document.documentElement.dataset.ready = "";
      }, 900),
    );
  }, []);
  return at.map((m) => <span key={m.n} className="pic-mark" data-dark={m.dark || undefined} style={{ left: m.x, top: m.y }}>{m.n}</span>);
}
/* ?loop=undo-toast&sky=day|night : one piece in its tile, for record.mjs */
const root = createRoot(document.getElementById("root")!);
const card = q.get("card");
if (card) root.render(<CardDemo id={card} />);
else if (loop) root.render(<div id="shot" className="pic-loop">{LOOPS_DRAW[loop]}</div>);
else
  root.render(
    <div id="shot" className="pic" data-form={form} style={{ width: scene.size[form] }}>
      {DRAW[q.get("scene") ?? "orders"]}
      {q.get("marks") !== "0" && <Marks />}
    </div>,
  );
