/* The README's pictures and the pieces they show. `id` is the piece's name in catalog.json: build-free.mjs stops if one
   isn't free. `find` is where it stands in the scene, `at` where its number goes (a share of its box, then pixels).
   `size` is the width the screen is laid out at: a real window, whole, then scaled to GitHub's column. */
export const SCENES = {
  orders: {
    file: "examples/OrdersScreen.tsx",
    size: { desk: 1024, phone: 390 },
    marks: [
      { n: 1, id: "top-bar-block", find: '[data-slot="top-bar-block"]', at: [0, 0.5, 330, 0], phone: [0, 0.5, 84, -9] },
      { n: 2, id: "mu-area-chart", find: ".mu-area-chart", at: [0, 0, 3, 3] },
      { n: 3, id: "mu-progress-ring", on: "desk", find: '[data-slot="mu-progress-ring"]', at: [0, 0, 3, 3] },
      { n: 4, id: "filter-bar", find: ".mu-filter-bar", at: [0, 0.5, 294, 0] },
      { n: 5, id: "data-table", find: ".mu-data-table", at: [0, 0, 3, 3] },
      { n: 6, id: "workspace-switcher", on: "desk", find: ".mu-ws", at: [0, 0.5, 148, -8] },
      { n: 7, id: "entity-row", on: "desk", find: ".mu-entity-row", at: [0, 0.5, 134, -9] },
      { n: 8, id: "user-menu", on: "desk", find: ".mu-user-menu", at: [0, 0.5, 150, -9] },
      { n: 9, id: "tab-bar", on: "phone", find: ".mu-tab-bar", at: [0.6, 0, 0, 0] },
    ],
  },
};
