# Changelog

What changed in the free pieces, newest first. Dates are the day it reached this repository. The app pieces share one version, 1.0.0 today.

## 24 December 2026

**New**
- `Link card`: a pasted link as a line, a row or a card with its picture. It asks the web for nothing: you hand it what it shows.
- `Contents list`: a long page's headings, each with how long is left to read, and one line that opens on a phone.
- `Editable title`: rename a project, a section or a file where it stands. If a save is refused, your words stay, with Try again and Undo.
- `Number input`, `Date picker` and `Time picker`. Type "tomorrow", "+3" or "930p" and they know what you mean.
- `Calendar` and `Tree`, each on its own: a month to pick from, and folders you move through with the keyboard.
- `Avatar` can say someone is away (`mark="away"`): the face goes grey, with a hollow ring.
- `Icon sidebar` opens (`folds`): the icons stay where they are and their names and counts come out beside them. A key, ⌘B or Ctrl+B does it, and the device remembers.
- `Money amount` and `Printable page`: one amount in any currency, and an invoice, statement or receipt as it prints.
- `Timer` and `Time entry`: start, pause and stop the time on a project, and put a logged hour right in its own row.
- `Insight card`: one thing to know, in a sentence, with a small chart or a big number under it.
- Japanese and Simplified Chinese in every app piece that says something of its own, down to the words only a screen reader hears. They sit in a `words` folder beside the piece. English stays as it was, and your own words still win.
- `Grouped bar chart` can compare things as well as dates (`things`). Every name is shown, on two lines where one has no room.
- `Save bar` can say what still stops a save (`problem`).
- `Appearance settings` brings `useAppearanceLight()`, which applies day, night or the device's own on your page.

**Fixed**
- The pointer is a plain arrow over an app's own words, not a typing cursor. In fields, and on a page people read and copy, it stays as it was.
- On a phone: a `Toast notification` always shows its ×, `Segmented control` narrows when the phone is turned upright, a `List row` puts its button under its words before they get narrow, and colour swatches stand far enough apart for a finger.
- `Searchable select`: opened with one already chosen, what you type replaces its name instead of joining it.
- A date that is missing or can't be read shows as nothing, never as "Invalid Date" or 1970, and no longer takes the page down. This covers `Timer`, `Time entry` and everything else that writes a day.
- `Data table` and `Table parts`: sorting a long table no longer freezes the page. Only the rows in or near the window glide, and past 1,000 rows none do.
- Charts read their width before they are first drawn, so they no longer grow as a page loads.
- `Button`, held to confirm: one long press can no longer carry on into the button that takes its place.
- `Settings row` on a phone: a switch stays at the end of its row.
- `Checkbox` keeps its square corners in a very round theme, so it never looks like a radio.
- `Slider` no longer leaves a page a few pixels too wide when the window narrows.
- `Settings layout` and `Sidebar`: the scroll bar lies over the list's edge, so a lit row keeps its full width.

## 23 December 2026

**New**
- A new front page, a catalogue with a picture of every piece, and five example screens you can copy: orders, settings, customers, signing in, and a refund card.
- `Dialog` can stay open until its own button is pressed (`held`), for things shown only once.

**Fixed**
- `Button` drawn as a router's link keeps the link's own address and press, and gives the focus back if it is drawn again.
- `Reactions` on a phone: a long message leaves room for its button, and only a key press moves the focus into the menu.
- `Plasma slider` and `Code beads` no longer widen the page on a phone.
- `Code beads`: the words for a right code are darker by day, so they are easier to read.

## 22 December 2026

**New**
- `Data table` and `Filter bar`, with the parts they stand on: `Filter rule`, `Column menu` and `Column resizer`.
- `Area chart` and `Grouped bar chart`.

## 21 December 2026

**New**
- The first free set: buttons, inputs, menus, tables, two charts, playful pieces and illustrations.
- Later the same day, 26 more: the settings, sidebar and top bar blocks, and parts such as the checklist, the banner and the user menu.
