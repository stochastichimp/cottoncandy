// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the upload done figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "upload-done-figure": {
    label: "前面带对勾的云朵",
    say: {
      cloud: "云朵，文件已上传",
    },
  },
} satisfies WordPack;

export default zhHans;
