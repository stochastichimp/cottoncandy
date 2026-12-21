<!-- @mu-release 1.0.0 -->
# Figure geometry

The rules every figure is drawn to, so a new one is right the first time. Each is checked on the figure at 3×, light and dark, before it is shown. A rule that turns out wrong is changed here first, then in the figures.

## The use case first

- One screen, one moment: where it shows (an empty view, a status, a done), what the person just did, what the one button says. Write the title, the hint and the button first; the figure draws that sentence.
- One subject, one idea, one answer to the hand. No two figures share a subject or a pose.

## The grid

- One true isometric camera (`ISO`), one 240 × 180 frame. The view fits the rest pose and every answer pose by arithmetic (`viewOf`), so nothing leaves the frame at any reach.
- Every figure stands on a plinth, `PLINTH` (4) high, imported from the core, its corners from the radius scale (a single round foot may stand on a round plinth, its radius passed), its edge at least 2.5 out from the object at its furthest reach in any pose (more where a part needs room to move); heights on it are written from `PLINTH`, never as raw world numbers. Parts stand on the plinth or on a deck on it. Nothing floats at rest unless floating is the idea (a mug coming down, a sheet dropping in).

## Axes

- Every part sits on the x or the y axis of its object, or on an upright plane through one of them.
- An object stands square on the grid: its axes are the world's. It may be turned a quarter (90°, 180°, 270°) so the face that names it is on +x or +y, the faces we see; never by another angle.
- Nothing is turned to face the eye: no part on the 45° plane between the axes. Glass, a liquid's surface seen through a mouth, or a round body with no axis of its own (a ball, a bulb, a dome, an egg, a flame, a drop) may be drawn from the camera (`viewVec(sc.cam)`): a disc square to the eye, 0.05 thick, so its outline is true from here; its comment says so.
- Nothing is tipped by a stray angle. A part tipped on purpose (a knocked-over tile) says so in its comment.

## Rows and gaps

- Items in a row share one centre line and equal gaps, measured edge to edge, handles counted.
- A row is centred on what it sits on, handles included.
- A grid of items (two by two) has the same gap both ways.

## Seating

- A key sits in a well concentric with it: the well's ring is the key's radius + 0.8.
- A part at the end of a bar with round ends sits on the centre of that round end: the bar's corner radius is half its depth.
- A done item may sit a little lower than a waiting one, about two thirds of its height, and stays on the same line.

## Marks on a face

- A tick, digits, code cells, a chart's bars: drawn in the plane of the face they are on, through that face's own matrix, never in screen space.
- A small made part (a seam, a vent, a label line) is a `detail`. It drops out under 160 px, so the figure must still read without it. A sign that tells the state (a tick, a pause, a warning) is a `line` at `WEIGHT.mark`, never a detail.
- A line or a detail is drawn in `body` or an accent; `paper` and `dark` are for solids (`dark` is a hole or a screen, never a raised part).
- Shared shapes come from the core: `arcBand` for a hood, a handle, a band or a ring cut once; `TICK` for a tick; `scale` for a part drawn at another size.

## Light and lines

- The light comes from above: tops lightest. The one soft shadow falls front-right in both themes; never draw a shadow by hand.
- Line weights come only from `WEIGHT` (seam, hair, fine, line, mark, wire, track, band, edge), never a raw number.

## Colour on the drawing

- One accent part, big enough to read at 240 px (a key, a mug, a band, a tab). A figure whose only accent is a thin line is wrong.
- A line drawn on its own in the accent (a tick, a handle, a band) takes the accent's lit side; the outline of a solid keeps the darker silhouette.
- A ghost (where a thing goes, or a thing not there yet) is dashed, and the dash means only that, or a real perforation (a ticket's tear line), or stitching. It is neutral, in the ink, when the accent could be red: a red dashed outline reads as missing, or an error. A beam of light or a trace of motion is not a ghost: a beam or a glow is `light`, a soft flat tint of the accent with no outline.
- A second accent only for a real second part that reads at 240 px (`second`: a socket's target, a progress track). Otherwise the figure has one accent.
- A status figure carries its tone (fail cherry, ask amber); its accent part is in that tone.

## Motion

- A pose is plain numbers (`rest`). `answer(part, reach, aim)` gives the target pose and the core springs carry each value there: glide for travel and measures, pop (listed in `pops`) for a body that seats, hops or clicks.
- Small and calm: one answer per part, showing the state (it seats, lifts, fills), then home. No idle loop unless `play` is set.
- `spread` staggers values for a riffle, about 300 ms in all at most.
- `follows` only for a figure that looks toward the hand.
- Under reduced motion the rest pose is the picture; a part picked by a key still shows, landed at once.
