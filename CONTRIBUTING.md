# Helping out

Thank you. Three kinds of help are the most useful here.

- **Say what broke.** [A fault report](https://github.com/stochastichimp/cottoncandy/issues/new/choose) with the piece's name and a way to see it is worth a lot.
- **Say what you miss.** A wish with the screen you were building tells us more than a list of props.
- **Send a fix.** Small ones are welcome straight away. For a new piece or a new prop, open a wish first, so you don't build something we can't take.

## How a fix travels

The pieces are made in CottonCandy's own library and brought here by a script. So a change to anything under `components/`, or to this repository's lists and pictures, can't be merged as it is: the next update would write over it.

1. Open a pull request here with your change. Small and about one thing is best.
2. We try it and carry it into the library, where the full set of checks runs.
3. It comes back here with the next update, and we close your pull request with a link to it. Your name goes in the [changelog](CHANGELOG.md).

Fixes to `examples/`, `scripts/` and the written pages other than `README.md` and `CATALOG.md` are merged here directly.

## Run it on your computer

You need Node 22 or newer.

```bash
git clone https://github.com/stochastichimp/cottoncandy.git
cd cottoncandy
npm install
npm run typecheck
```

The front page and the catalogue are written by a script. To change their words, edit `scripts/readme.mjs`, `scripts/catalog-page.mjs` or `scripts/words.mjs`, then run:

```bash
node scripts/catalog-page.mjs
node scripts/readme.mjs
```

## What a piece must keep

- It works from the keyboard, and it says its name, role and state to a screen reader.
- It reads by day and by night, and in your theme as well as ours. No fixed colours.
- It holds still for people who ask for less motion.
- It fits a phone.
- Its words are plain and short, and can be replaced through its `labels`.

By sending a change you agree that it is shared under the [MIT licence](LICENSE).
