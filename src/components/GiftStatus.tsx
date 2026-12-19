import { changeTracking, tracking, type Delivery, type Gift } from "../gifts";

const stages = [
  ["idea", "Idea", "bg-purple-100 text-purple-800"],
  ["planned", "Planned", "bg-amber-100 text-amber-900"],
  ["bought", "Purchased", "bg-emerald-100 text-holly"],
] as const;

interface Props {
  item: Gift;
  update: (changes: Partial<Pick<Gift, "status" | "notes">>) => void;
}

export function GiftStatus({ item, update }: Props) {
  const { stage, delivery, wrapped } = tracking(item);

  return (
    <div className="flex flex-col items-start sm:items-end">
      <div role="group" aria-label={`${item.name} status`} className="grid grid-cols-[49px_70px_87px] gap-0.5">
        {stages.map(([value, label, color]) => (
          <button
            type="button"
            key={value}
            aria-pressed={value === stage}
            className="group flex h-11 items-center justify-center rounded-lg text-xs"
            onClick={() => {
              if (value !== stage) update(changeTracking(item, { stage: value }));
            }}
          >
            <span className={`flex items-center justify-center gap-0.5 w-full h-[26px] rounded-lg transition-colors ${
              value === stage ? color + " font-semibold" : "text-silver group-hover:bg-frost group-hover:text-coal"
            }`}>
              {value === stage && <span aria-hidden="true" className="text-[10px]">✓</span>}
              {label}
            </span>
          </button>
        ))}
      </div>
      {stage === "bought" && (
        <div className="flex flex-wrap gap-x-4 items-center text-xs text-silver">
          <label className="flex items-center gap-1.5">
            Delivery
            <select
              aria-label={`${item.name} delivery`}
              className="bg-white border border-frost text-coal rounded-lg px-1 min-h-9"
              value={delivery}
              onChange={(e) => update(changeTracking(item, { delivery: e.target.value as Delivery }))}
            >
              <option value="inHand">In hand</option>
              <option value="ordered">Ordered</option>
              <option value="shipped">Shipped</option>
              <option value="delayed">Delayed</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 min-h-10 has-disabled:opacity-50">
            <input
              type="checkbox"
              aria-label={`${item.name} wrapped`}
              className="size-4 accent-holly"
              checked={wrapped}
              disabled={delivery !== "inHand"}
              onChange={(e) => update(changeTracking(item, { wrapped: e.target.checked }))}
            />
            Wrapped
          </label>
        </div>
      )}
    </div>
  );
}
