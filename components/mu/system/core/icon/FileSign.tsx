"use client";
// @mu-release 1.0.0
import "../tokens.css";
import { forwardRef } from "react";
import { Icon, type IconGlyph, type IconSize } from "./Icon";
import { File, FileAudio, FileSpreadsheet, FileText, Film, Folder, Image } from "./icons";

/* one kind, one sign and one hue, wherever a file stands: folders and documents blue, sheets green, pictures and films
   violet, plain words amber; anything else keeps the words' own grey */
const KINDS: [RegExp, IconGlyph, string?][] = [
  [/\.(png|jpe?g|gif|webp|avif|svg|heic|tiff?)$/i, Image, "violet"],
  [/\.(mp4|mov|webm|mkv)$/i, Film, "violet"],
  [/\.(mp3|m4a|wav|ogg|flac)$/i, FileAudio],
  [/\.(csv|tsv|xlsx?|ods|numbers)$/i, FileSpreadsheet, "green"],
  [/\.(txt|md)$/i, FileText, "amber"],
  [/\.(pdf|docx?|odt|rtf|pages)$/i, FileText, "blue"],
];

export type FileSignProps = {
  /** The file's name: its ending says the kind. */
  name: string;
  folder?: boolean;
  /** Your own glyph in its place, in the kind's colour. */
  icon?: IconGlyph;
  size?: IconSize;
  className?: string;
};

/** A file's sign, by the ending of its name, in its kind's colour. */
export const FileSign = forwardRef<SVGSVGElement, FileSignProps>(function FileSign(
  { name, folder, icon, size = 16, className },
  ref,
) {
  const kind = KINDS.find(([ending]) => ending.test(name));
  const hue = folder ? "blue" : kind?.[2];
  return (
    <Icon
      ref={ref}
      data-mu-system="core"
      icon={icon ?? (folder ? Folder : (kind?.[1] ?? File))}
      size={size}
      className={className}
      style={hue ? { color: `var(--mu-sign-${hue})` } : undefined}
    />
  );
});
