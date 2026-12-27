/* The README's pictures and the pieces they show. `id` is the piece's name in catalog.json: build-free.mjs stops if one
   isn't free. `find` is where it stands in the scene, `at` where its number goes (a share of its box, then pixels).
   `asked` scenes are photographed only when named: shoot.mjs agents.
   `size` is the width the screen is laid out at: a real window, whole, then scaled to GitHub's column. */
export const SCENES = {
  /* a chat with an agent: the page links to its code and shows no picture. `needs` names the marked pieces and the working dots, which show once a message is sent */
  agents: {
    file: "examples/AgentChats.tsx",
    asked: true,
    needs: ["sidebar-block", "top-bar-block", "core-key", "voice-composer", "core-working-dots"],
    size: { desk: 1024, phone: 390 },
    marks: [
      { n: 1, id: "sidebar-block", on: "desk", find: '[data-slot="sidebar-block"]', at: [0, 0, 106, 66] },
      { n: 2, id: "top-bar-block", find: '[data-slot="top-bar-block"]', at: [0, 0.5, 418, 0], phone: [0, 0.5, 106, -9] },
      { n: 3, id: "core-key", find: ".agent-chats-ideas > :first-child", at: [0, 0.5, -18, 0] },
      { n: 4, id: "voice-composer", find: ".agent-chats-page > :last-child", at: [0, 0, 6, 6] },
    ],
  },
  /* the first picture on the page. Kept as drawn on 26 December: it is only drawn again when named */
  orders: {
    file: "examples/OrdersScreen.tsx",
    asked: true,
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
  /* the same card in two themes; in the look a new app gets, not ours */
  theme: { file: "examples/RefundCard.tsx", needs: ["core-card", "core-field", "core-key", "core-segmented"], size: { desk: 1024, phone: 390 }, marks: [] },
  /* the three starting sets: `needs` is what one command installs; readme.mjs stops if a scene uses more than it brings */
  settings: { file: "examples/SettingsScreen.tsx", needs: ["settings-layout-block", "profile-block", "appearance-block", "workspace-general-block", "top-bar-block", "empty-view"], size: { desk: 1024, phone: 390 }, marks: [] },
  customers: { file: "examples/CustomersScreen.tsx", needs: ["data-table", "filter-bar", "search-field", "breadcrumb", "top-bar-block", "core-avatar", "core-chip"], size: { desk: 1024, phone: 390 }, marks: [] },
  "first-days": { file: "examples/FirstDays.tsx", needs: ["core-otp-field", "password-strength", "avatar-upload", "checklist", "core-card", "check-email-figure", "core-secret-field"], size: { desk: 1024, phone: 390 }, marks: [] },
  /* what Pro looks like: the website's own published picture, with its mark */
  pro: { size: { desk: 1024 }, marks: [] },
  /* the picture a shared link shows; it is set by hand in the repository's settings */
  social: { asked: true, size: { desk: 1280 }, marks: [], sky: "night", dsf: 1 },
};
