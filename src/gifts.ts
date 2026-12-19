import type { Doc } from "../convex/_generated/dataModel";

export type Gift = Doc<"items">;
export type Stage = "idea" | "planned" | "bought";
export type Delivery = "inHand" | "ordered" | "shipped" | "delayed";
type Tracking = Pick<Gift, "status" | "notes">;

export function stageOf(status: Gift["status"]): Stage {
  return status === "idea" || status === "planned" ? status : "bought";
}

// The deployed schema already stores shipped, delayed and wrapped. A separate
// first line preserves the one extra delivery state across devices and exports.
const orderTag = "[Ordered]\n";
export function tracking(item: Tracking) {
  const stage = stageOf(item.status);
  const ordered = item.status === "bought" && item.notes.startsWith(orderTag);
  const delivery: Delivery = item.status === "shipped" || item.status === "delayed"
    ? item.status : ordered ? "ordered" : "inHand";
  return {
    stage, delivery, wrapped: item.status === "wrapped",
    notes: ordered ? item.notes.slice(orderTag.length) : item.notes,
  };
}

export function changeTracking(item: Tracking, update: Partial<ReturnType<typeof tracking>>): Partial<Tracking> {
  const next = { ...tracking(item), ...update };
  const status = next.stage !== "bought" ? next.stage
    : next.delivery === "shipped" || next.delivery === "delayed" ? next.delivery
    : next.delivery === "inHand" && next.wrapped ? "wrapped" : "bought";
  const notes = (status === "bought" && next.delivery === "ordered" ? orderTag : "") + next.notes;
  return {
    ...(status !== item.status && { status }),
    ...(notes !== item.notes && { notes }),
  };
}

export function money(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: Math.round(value * 100) % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function summarize(items: Pick<Gift, "cost" | "status">[]) {
  let ideas = 0, planned = 0, purchased = 0, unpriced = 0;
  let spentCents = 0, plannedCents = 0;
  for (const item of items) {
    const stage = stageOf(item.status);
    if (stage === "idea") {
      ideas++;
      continue;
    }
    if (item.cost === 0) unpriced++;
    if (stage === "planned") {
      planned++;
      plannedCents += Math.round(item.cost * 100);
    } else {
      purchased++;
      spentCents += Math.round(item.cost * 100);
    }
  }
  return {
    ideas, planned, purchased, unpriced, itemCount: planned + purchased,
    committed: plannedCents / 100, spent: spentCents / 100,
  };
}

export type Summary = ReturnType<typeof summarize>;

// Planned gifts reserve funds, but only purchases count as spending.
export function recipientBudget({ budget, spent, committed }: Pick<Summary, "spent" | "committed"> & { budget: number }) {
  const remaining = Math.round(budget * 100) - Math.round(spent * 100);
  const afterPlans = remaining - Math.round(committed * 100);
  const balanceLabel = afterPlans < 0
    ? (committed > 0 ? "over with plans" : "over")
    : (committed > 0 ? "left after plans" : "left");
  return {
    spending: `${money(spent)} / ${money(budget)}`,
    planned: committed > 0 ? `${money(committed)} planned` : null,
    overspent: remaining < 0,
    overWithPlans: afterPlans < 0,
    balance: `${money(Math.abs(afterPlans) / 100)} ${balanceLabel}`,
  };
}

export function giftCount({purchased, itemCount}: Summary) {
  if (!itemCount) return "0 gifts";
  return `${purchased} of ${itemCount} ${itemCount === 1 ? "gift" : "gifts"} purchased`;
}

// Keep both tags readable by older clients. Only parse leading tags so
// renaming or toggling one flag never removes the other flag.
const tags = /^(?:\[(?:stocking|santa)\]\s*)+/i;

export function isStocking(name: string) {
  return /\[stocking\]/i.test(name.match(tags)?.[0] ?? "");
}

export function isSanta(name: string) {
  return /\[santa\]/i.test(name.match(tags)?.[0] ?? "");
}

export function displayName(name: string) {
  return name.replace(tags, "");
}

export function taggedName(name: string, stocking: boolean, santa = isSanta(name)) {
  return (stocking ? "[Stocking] " : "") + (santa ? "[Santa] " : "") + displayName(name).trim();
}

export function groupGifts(items: Gift[]) {
  const gifts = items.filter(i => !isStocking(i.name));
  const stocking = items.filter(i => isStocking(i.name));
  const santa = items.filter(i => isSanta(i.name)).map(i => stageOf(i.status));
  return {
    gifts: { items: gifts, ...summarize(gifts) },
    stocking: { items: stocking, ...summarize(stocking) },
    santa: (["bought", "planned", "idea"] as const).find(stage => santa.includes(stage)),
  };
}
