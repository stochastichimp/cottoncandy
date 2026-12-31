# Changelog

What changed in the free pieces, newest first. Dates are the day it reached this repository. The app pieces share one version, 1.0.0 today.

## 31 December 2026

Many pieces are improved; install them again to get the latest.

## 30 December 2026

Many pieces are improved; install them again to get the latest.

**New**
- `Grip`: a handle that moves a figure by hand, such as the line between two shares.

**Changed**
- `Data table`: it stays quick with thousands of rows picked.

## 28 December 2026

An app that runs, and the pieces an agent needs to ask first.

**New**
- `Agent tasks`: an app with one list of jobs, whether you do them or an agent does. An agent stops to ask, you say yes or answer, and it goes on. It comes with four sample agents, and `sample-agents.ts` is the one file to replace with your own.
- Free with it: `Approval card`, `Approvals inbox`, `Task list`, `Agent plan`, `Prompt composer`, `Attachment chip`, `Message queue toggle` and `App frame`.
- `Radio columns`: one choice laid out in columns. `Segmented timeline`: a line cut into named parts.
- `Date range picker`, `2D slider`, `Timer`, `Tab menu`, `Board column header` and `Cell navigation` have a line of their own here.
- `Line chart` can mark the day something changed (`change`), and say in a sentence what the line shows (`answer`).
- `Calendar` can show how full each day is, in three steps (`fills`).
- `Icon sidebar` has room over and under its places (`over`, `under`), and can open narrower (`openSize`).
- `Section header` can head a card or a whole page (`heads`), with a quiet note beside the name (`note`).
- `Searchable select` can always keep one thing chosen (`keep`). `Text field` can go without its edge until it's used (`quiet`).
- `Button`: you choose where an icon button's name stands (`tipSide`).

**Changed**
- `Sidebar` and `Chat list item` draw a flat robot in code, in the same eight colours. They no longer bring any pictures. To keep another face, hand it to `face`.
- `Bot avatar`, the robot drawn in 3D, is part of Pro now and has left this repository. The copy in your project stays yours, under the licence it came with.
- Many pieces have plainer names, the ones the website uses: `Chat list row` is `Chat list item`, `Table parts` is `Table`, `Collapsible section` is `Accordion`. The `Timer` of before is `Time tracker`, and `Timer` is now the small clock inside it. Their install names and folders are as they were.
- `Agent orb`, the page wrapper and the illustration engine are no longer listed as pieces of their own. They still arrive with what needs them.

**Fixed**
- A page that only says `dir="rtl"` is mirrored in full: sliders, switches, progress bars and arrows follow it.
- `Slider`: a finger that swipes up or down over it scrolls the page and changes nothing.
- `Searchable select`: "lucia" finds Lucía.
- `Button` with an icon alone shows only its tick or its sign, and a pressed button can be read in high contrast.
- `Message reactions`: "You and 3 more" counts you once.
- `Drag to attach`: after a photo that failed is tried again, the message waits for you to press Send.
- `Dialog` over a drawer: closing it puts the focus back in the drawer. `Toast notification` stands beside an open drawer.
- `File drop button`: the file can be seen in the air, by day and by night.

## 26 December 2026

Colour, and less to press.

**New**
- CottonCandy has a new logo.
- `Bot avatar`: all eight robots are brighter. Their pictures are new files in `public/mu/bot/2`. The earlier ones still work if your page names them.
- `Icon tile` takes a colour (`hue`), or a name (`name`) and draws its first letter on a colour of its own.
- `Avatar` can show a company's logo whole (`logo`), with no circle round it.
- `Sidebar`: a menu on every chat to pin, rename, archive or delete it, with Undo. New chat can ask which agent. Chats can be filtered, sorted and kept in folders.
- `Workspace switcher` and `Icon sidebar` can hold Sign out (`onSignOut`). The sidebar can hold New workspace too.
- `Calendar` can show how busy each day is (`bars`) and mark the week you're looking at (`marked`).
- `Dropdown menu`: a second line under a row (`description`). A menu that picks a value can open as a sheet on a phone (`pick`).
- `Radio group` can look like a menu's rows (`variant="panel"`).
- `Card` can go without its frame, inside a panel that has one (`bare`).
- `Data table` can put a small mark before a cell's words (`lead`), and a search with no match can offer a way back (`filtered`).
- `Banner` can keep its error code folded away until it's asked for (`foldCode`).
- `Settings row` has room for a quiet note, such as "Updated 9 minutes ago" (`said`).
- `Time entry` can offer More, for what its row has no room for (`onMore`). `Profile settings` has room for a clock choice (`clock`).

**Changed**
- `Switch` is green when it's on. Set `--mu-switch-on` to your `--mu-ink` to have the old look back.
- `Banner` is one slim row, and `Timer` is three.
- `Settings layout`: the menu beside the page is 240 wide, not 320. Its title has a row of its own, with the switch under it.
- `Drawer` is made for forms 420 wide. On a phone its two buttons share one row.
- `Segmented control`, and up to three tabs in a panel, are 36 tall on a phone, not 44. Each still answers a finger over 44.
- `Danger zone` shows no Delete row until you pass `onDelete`, and `Workspace settings` no Language row until you pass `languages`.

**Fixed**
- `Searchable select`: typing right after a choice replaces it, not only when the list is opened again.
- `One-time code input`: a new code that can't be sent says so, and the button is free to press again.
- `Date picker` and `Time picker`: a value set from outside replaces one that was refused, and the form is no longer blocked.
- `Date picker` in Japanese and Chinese writes the day in figures, so it fits half a form.
- `Tabs`: the line under the current tab is the right width when the page first loads.
- `Button` with an icon alone is round in the Modern look, like every other button.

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
