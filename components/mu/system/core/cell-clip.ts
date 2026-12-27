// @mu-release 1.0.0

/* ══ cottoncandy core: a sheet's clipboard ═════════════════
   Installed once, at components/mu/system/core/cell-clip.ts. Cells as
   the tab-separated text a spreadsheet copies and pastes (quoted where a
   cell holds a tab, a line break or a quote), and the two ways it
   travels: the page's own copy, cut and paste events on a sheet's cells
   (⌘ or Ctrl with C, X and V), and the system clipboard for a menu's
   Copy, Cut and Paste rows. The cell plan writes and reads the text; the
   core cells hand it their events; a sheet's menu calls clipBy. */

// a cell's place and a range by its two corners, as the cell plan writes them (kept here, so neither file needs the other's)
type Pt = [row: number, column: number];
type Box = [Pt, Pt];

const quote = (s: string) => (/[\t\n\r"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** A range's words as tab-separated text: a tab between cells, a line break between rows. */
export const cellsText = (box: Box, words: (p: Pt) => string) => {
  const rows: string[] = [];
  for (let r = box[0][0]; r <= box[1][0]; r++) {
    const row: string[] = [];
    for (let c = box[0][1]; c <= box[1][1]; c++) row.push(quote(words([r, c])));
    rows.push(row.join("\t"));
  }
  return rows.join("\n");
};

/** Tab-separated text as rows of words: quoted cells may hold tabs, line breaks and "" for a quote; \r\n and a
 *  last line break are read as a spreadsheet writes them. */
export function cellsFrom(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  const t = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (t[i + 1] === '"') {
        cell += ch;
        i++;
      } else quoted = false;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === "\t" || ch === "\n") {
      rows.at(-1)?.push(cell);
      cell = "";
      if (ch === "\n") rows.push([]);
    } else cell += ch;
  }
  rows.at(-1)?.push(cell);
  return rows;
}

/** What a sheet's clipboard is handed: its range as text (cut clears it; null when there is none), and text pasted
 *  into it (false when it took none). The cell plan's engine is one. */
export type CellsClip = { copy: (cut?: boolean) => string | null; paste: (text: string) => unknown };

type Clip = {
  target: EventTarget | null;
  clipboardData: DataTransfer | null;
  preventDefault(): void;
};

/** The page's copy, cut and paste events, taken only on a cell `at` finds (a field in the head, or an editor's
 *  pop-up, keeps its own): spread on the sheet. */
export function clipEvents(sheet: CellsClip, at: (target: EventTarget | null) => unknown) {
  const out = (e: Clip, cut?: boolean) => {
    const text = at(e.target) ? sheet.copy(cut) : null;
    if (text !== null) {
      e.clipboardData?.setData("text/plain", text);
      e.preventDefault();
    }
  };
  return {
    onCopy: (e: Clip) => out(e),
    onCut: (e: Clip) => out(e, true),
    onPaste: (e: Clip) =>
      at(e.target) && sheet.paste(e.clipboardData?.getData("text/plain") ?? "") && e.preventDefault(),
  };
}

/** Whether this page reaches the system clipboard: writing (a menu's Copy and Cut), or reading too (`paste`). ⌘C, ⌘X
 *  and ⌘V need neither. */
export const clipCan = (paste?: boolean) => {
  const c = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  return !!c?.writeText && (!paste || !!c.readText);
};

/** A menu's Copy, Cut or Paste, through the system clipboard. `sheet` is read again once the clipboard answers, so
 *  pass a getter for the sheet as drawn then. A cut clears only once its words are written; a refusal (no permission,
 *  no words) changes nothing. */
export function clipBy(how: "copy" | "cut" | "paste", sheet: () => CellsClip) {
  const c = navigator.clipboard;
  if (how === "paste") return c.readText().then((t) => sheet().paste(t), Boolean);
  const text = sheet().copy();
  return text === null ? Promise.resolve() : c.writeText(text).then(() => how === "cut" && sheet().copy(true), Boolean);
}
