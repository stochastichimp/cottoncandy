// @mu-release 1.0.0
import { loadPacks } from "../../../core/language";

/* Every pack Japanese needs, the app's and those of the blocks and parts it composes, merged. The app asks for this file
   when the language is chosen, so an English page carries neither the words nor this list. */
export const load = () =>
  loadPacks([
    () => import("./ja"),
    () => import("../../../attachment-chip/words/ja"),
    () => import("../../../blocks/app-frame-block/words/ja"),
    () => import("../../../blocks/approvals-block/words/ja"),
    () => import("../../../blocks/tasks-block/words/ja"),
    () => import("../../../core/action/words/ja"),
    () => import("../../../core/avatar/words/ja"),
    () => import("../../../core/chip-row/words/ja"),
    () => import("../../../core/chip/words/ja"),
    () => import("../../../core/copy-key/words/ja"),
    () => import("../../../core/disclosure/words/ja"),
    () => import("../../../core/field/words/ja"),
    () => import("../../../core/key/words/ja"),
    () => import("../../../core/link/words/ja"),
    () => import("../../../core/orb/words/ja"),
    () => import("../../../core/progress/words/ja"),
    () => import("../../../core/resizable-split/words/ja"),
    () => import("../../../core/section-head/words/ja"),
    () => import("../../../core/sheet/words/ja"),
    () => import("../../../core/skeleton/words/ja"),
    () => import("../../../core/skip-link/words/ja"),
    () => import("../../../core/tabs/words/ja"),
    () => import("../../../core/toast/words/ja"),
    () => import("../../../empty-view/words/ja"),
    () => import("../../../entity-row/words/ja"),
    () => import("../../../mu-approval-card/words/ja"),
    () => import("../../../mu-plan-list/words/ja"),
    () => import("../../../mu-prompt-composer/words/ja"),
    () => import("../../../queue-switch/words/ja"),
    () => import("../../../search-field/words/ja"),
    () => import("../../../tab-bar/words/ja"),
    () => import("../../../theme-switch/words/ja"),
    () => import("../../../tick-bar/words/ja"),
    () => import("../../../user-menu/words/ja"),
  ]);
