// @mu-release 1.0.0
import { loadPacks } from "../../../core/language";

/* Every pack Simplified Chinese needs, the app's and those of the blocks and parts it composes, merged. The app asks for this file
   when the language is chosen, so an English page carries neither the words nor this list. */
export const load = () =>
  loadPacks([
    () => import("./zh-Hans"),
    () => import("../../../attachment-chip/words/zh-Hans"),
    () => import("../../../blocks/app-frame-block/words/zh-Hans"),
    () => import("../../../blocks/approvals-block/words/zh-Hans"),
    () => import("../../../blocks/tasks-block/words/zh-Hans"),
    () => import("../../../core/action/words/zh-Hans"),
    () => import("../../../core/avatar/words/zh-Hans"),
    () => import("../../../core/chip-row/words/zh-Hans"),
    () => import("../../../core/chip/words/zh-Hans"),
    () => import("../../../core/copy-key/words/zh-Hans"),
    () => import("../../../core/disclosure/words/zh-Hans"),
    () => import("../../../core/field/words/zh-Hans"),
    () => import("../../../core/key/words/zh-Hans"),
    () => import("../../../core/link/words/zh-Hans"),
    () => import("../../../core/orb/words/zh-Hans"),
    () => import("../../../core/progress/words/zh-Hans"),
    () => import("../../../core/resizable-split/words/zh-Hans"),
    () => import("../../../core/section-head/words/zh-Hans"),
    () => import("../../../core/sheet/words/zh-Hans"),
    () => import("../../../core/skeleton/words/zh-Hans"),
    () => import("../../../core/skip-link/words/zh-Hans"),
    () => import("../../../core/tabs/words/zh-Hans"),
    () => import("../../../core/toast/words/zh-Hans"),
    () => import("../../../empty-view/words/zh-Hans"),
    () => import("../../../entity-row/words/zh-Hans"),
    () => import("../../../mu-approval-card/words/zh-Hans"),
    () => import("../../../mu-plan-list/words/zh-Hans"),
    () => import("../../../mu-prompt-composer/words/zh-Hans"),
    () => import("../../../queue-switch/words/zh-Hans"),
    () => import("../../../search-field/words/zh-Hans"),
    () => import("../../../tab-bar/words/zh-Hans"),
    () => import("../../../theme-switch/words/zh-Hans"),
    () => import("../../../tick-bar/words/zh-Hans"),
    () => import("../../../user-menu/words/zh-Hans"),
  ]);
