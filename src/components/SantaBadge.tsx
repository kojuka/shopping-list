import type { Stage } from "../gifts";

export function SantaBadge({ stage }: { stage?: Stage }) {
  if (!stage) return null;
  const label = { bought: "Santa gift purchased", planned: "Santa gift planned", idea: "Santa gift idea" }[stage];
  return (
    <span title={label} className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold whitespace-nowrap ${
      stage === "bought" ? "bg-rose-100 text-cranberry-dark" : "bg-amber-50 text-amber-900"
    }`}>
      <span aria-hidden="true">{stage === "bought" ? "✓ Santa" : stage === "planned" ? "Santa" : "Santa?"}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
