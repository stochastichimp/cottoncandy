"use client";

import { useState } from "react";
import { DaylightSwitch } from "@/components/mu/daylight-switch/DaylightSwitch";
import { Key } from "@/components/mu/system/core/key/Key";
import { AllCaughtUpFigure } from "@/components/mu/system/all-caught-up-figure/AllCaughtUpFigure";

export function Starter() {
  const [day, setDay] = useState(true);
  return (
    <section className={day ? "" : "dark"}>
      <DaylightSwitch checked={day} onCheckedChange={setDay} label="Day mode" />
      <AllCaughtUpFigure />
      <Key onClick={() => setDay(true)} disabled={day}>Reset to day</Key>
    </section>
  );
}
