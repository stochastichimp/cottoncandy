/* ?scene=orders&form=desk|phone&sky=day|night&marks=1 */
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { OrdersScreen } from "../../examples/OrdersScreen";
import { SCENES } from "./scenes.mjs";
import "./host.css";
import "./pictures.css";

const q = new URLSearchParams(location.search);
const scene = SCENES[q.get("scene") ?? "orders"]!;
const form = q.get("form") === "phone" ? "phone" : "desk";
const DRAW: Record<string, React.ReactNode> = {
  orders: <OrdersScreen form={form} mark="/press/cottoncandy-mark-white.svg" face="/people/lucia.avif" />,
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
createRoot(document.getElementById("root")!).render(
  <div id="shot" className="pic" data-form={form} style={{ width: scene.size[form] }}>
    {DRAW[q.get("scene") ?? "orders"]}
    {q.get("marks") !== "0" && <Marks />}
  </div>,
);
