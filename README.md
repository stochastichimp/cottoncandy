# CottonCandy Free

[Visual catalog](CATALOG.md) · [Starter example](examples/Starter.tsx) · [MIT license](LICENSE) · [CottonCandy](https://cottoncandy.dev)

96 free React 19 building blocks with TypeScript source. Select an image to open its demo or a name to see the code.

<table>
  <tr>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/components/daylight-switch"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/daylight-switch.webp"><img src="previews/light/daylight-switch.webp" width="225" alt="A sky switch that moves between sun and moon"></picture></a></td>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/components/metronome"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/metronome.webp"><img src="previews/light/metronome.webp" width="238" alt="A tempo display and dial with playback controls"></picture></a></td>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/components/court-button"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/court-button.webp"><img src="previews/light/court-button.webp" width="238" alt="A basketball slider with a hoop at the send end"></picture></a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="components/mu/daylight-switch/DaylightSwitch.tsx"><strong>Daylight switch</strong></a></td>
    <td align="center" width="33%"><a href="components/mu/metronome/Metronome.tsx"><strong>Metronome</strong></a></td>
    <td align="center" width="33%"><a href="components/mu/court-button/CourtButton.tsx"><strong>Court button</strong></a></td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/components/mu-line-chart"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-line-chart.webp"><img src="previews/light/mu-line-chart.webp" width="149" alt="Two colored lines tracking plays and saves over time"></picture></a></td>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/system/bot"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-bot.webp"><img src="previews/light/core-bot.webp" width="92" alt="A metallic bot with a black face and two lit eyes"></picture></a></td>
    <td align="center" valign="middle" width="33%"><a href="https://cottoncandy.dev/illustrations/empty/no-results"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/no-results-figure.svg"><img src="previews/light/no-results-figure.svg" width="192" alt="A magnifying glass on a search panel"></picture></a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="components/mu/system/mu-line-chart/MuLineChart.tsx"><strong>Line chart</strong></a></td>
    <td align="center" width="33%"><a href="components/mu/system/core/bot/Bot.tsx"><strong>Bot</strong></a></td>
    <td align="center" width="33%"><a href="components/mu/system/no-results-figure/NoResultsFigure.tsx"><strong>No results figure</strong></a></td>
  </tr>
</table>

**[Browse all 96 previews →](CATALOG.md)**

[25 components](CATALOG.md#components-25) · [59 primitives](CATALOG.md#primitives-59) · [12 illustrations](CATALOG.md#illustrations-12)

## Try the collection

Use TypeScript with the ES2023 library and browsers that support `Array.prototype.findLast` and `Array.prototype.findLastIndex`. The collection includes 13 shared dependencies. No account or Pro registry is required.

1. Start with a React 19 app configured for Tailwind CSS 4 and the shadcn theme variables. The alias `@/` should point to your source root.
2. Copy `components/mu` into that root's `components` folder. Check for an existing installation before copying. Keep your existing `lib/utils.ts` if it already exports the shadcn `cn` helper. Otherwise use the included helper.
3. Install the dependencies listed in [package.json](package.json). Copy the contents of `public/mu` into your app's `public/mu` directory for the Bot artwork. Keep the original file paths.
4. Copy [Starter.tsx](examples/Starter.tsx) into your app and render `<Starter />`. It uses one entry from each group. The components import their own CSS. Load the app's Tailwind stylesheet as usual.

## Use individual pieces

Find the entry in [catalog.json](catalog.json). Each visual entry includes paths to its light and dark previews (`preview` and `previewDark`) and a `demo` URL. The images are for the catalog only.

Copy all its files and the files in each entry listed under `requires`, following those dependencies recursively. Keep the source tree intact. Each entry lists its direct npm dependencies under `packages`.

## Check the source

In this directory run `npm install` followed by `npm run typecheck`. This is a source collection for a host application. It does not run a website or publish an npm package.

## License

The files in this repository are available under the [MIT License](LICENSE). Keep the copyright and license notice with copies or substantial portions. Third-party dependencies retain their own licenses.

This collection covers the free components, primitives and illustrations listed in the [catalog](CATALOG.md). The license applies to this repository only. CottonCandy Pro items and optional agent adapters are outside this collection.
