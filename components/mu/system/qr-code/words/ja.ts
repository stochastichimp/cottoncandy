// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the code's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "qr-code": {
    loading: "スキャン用QRコード",
    tooLong: "長すぎるためQRコードにできません。代わりにキーを使ってください。",
  },
} satisfies WordPack;

export default ja;
