# CottonCandy Free

[Catalog](CATALOG.md) · [Starter example](examples/Starter.tsx) · [MIT license](LICENSE) · [CottonCandy](https://cottoncandy.dev)

This source collection contains 25 interactive components, 59 design system primitives and 12 illustrations for React 19. Use TypeScript with the ES2023 library and browsers that support `Array.prototype.findLast` and `Array.prototype.findLastIndex`. The [catalog](CATALOG.md) links to each entry. Thirteen additional shared dependencies are included. There is no Pro registry or account setup.

## Try the collection

1. Start with a React 19 app configured for Tailwind CSS 4 and the shadcn theme variables. The alias `@/` should point to your source root.
2. Copy `components/mu` into that root's `components` folder. Check for an existing installation before copying. Keep your existing `lib/utils.ts` if it already exports the shadcn `cn` helper. Otherwise use the included helper.
3. Install the dependencies listed in [package.json](package.json). Copy the contents of `public/mu` into your app's `public/mu` directory for the Bot artwork. Keep the original file paths.
4. Copy [Starter.tsx](examples/Starter.tsx) into your app and render `<Starter />`. It uses one entry from each group. The components import their own CSS. Load the app's Tailwind stylesheet as usual.

## Use individual pieces

Find the entry in [catalog.json](catalog.json). Copy all its files and the files in each entry listed under `requires`, following those dependencies recursively. Keep the source tree intact. Each entry lists its direct npm dependencies under `packages`.

## Check the source

In this directory run `npm install` followed by `npm run typecheck`. This is a source collection for a host application. It does not run a website or publish an npm package.

## License

The files in this repository are available under the [MIT License](LICENSE). Keep the copyright and license notice with copies or substantial portions. Third-party dependencies retain their own licenses.

This collection covers the free components, primitives and illustrations listed in the [catalog](CATALOG.md). The license applies to this repository only. CottonCandy Pro items and optional agent adapters are outside this collection.
