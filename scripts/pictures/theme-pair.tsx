/* Make it yours: the same card twice, the second with two lines of its page's theme changed. */
import { RefundCard } from "../../examples/RefundCard";

const later = () => new Promise<void>(() => {});
export function ThemePair({ form }: { form: "desk" | "phone" }) {
  return (
    <div className="theme-pair" data-form={form}>
      <figure>
        <RefundCard onRefund={later} />
        <figcaption>shadcn’s own theme</figcaption>
      </figure>
      <figure className="theme-pair-yours">
        <RefundCard onRefund={later} />
        <figcaption>The same card, its colour and corners changed</figcaption>
      </figure>
    </div>
  );
}
