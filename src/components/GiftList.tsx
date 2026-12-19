import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  changeTracking, displayName, giftCount, isSanta, isStocking, money, taggedName, tracking,
  type Gift, type Stage, type Summary,
} from "../gifts";
import { SantaBadge } from "./SantaBadge";
import { DeliveryControls, GiftStatus } from "./GiftStatus";

interface Recipient extends Summary {
  _id: Id<"recipients">;
  name: string;
  budget: number;
  santa?: Stage;
  gifts: Summary & { items: Gift[] };
  stocking: Summary & { items: Gift[] };
}

type Changes = Partial<Pick<Gift, "name" | "cost" | "status" | "notes">>;

export function GiftList({ recipient, onBack }: { recipient: Recipient; onBack: () => void }) {
  const createItem = useMutation(api.items.create);
  const updateItem = useMutation(api.items.update);
  const deleteItem = useMutation(api.items.remove);
  const updateRecipient = useMutation(api.recipients.update);
  const deleteRecipient = useMutation(api.recipients.remove);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const available = recipient.budget - recipient.committed - recipient.spent;

  async function save(action: Promise<unknown>) {
    setError(false);
    try {
      await action;
      return true;
    } catch {
      setError(true);
      return false;
    }
  }

  async function addGift(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = taggedName(String(form.get("gift")), form.has("stocking"), form.has("santa"));
    if (saving || !displayName(name)) return;
    setSaving(true);
    const saved = await save(createItem({
      name, cost: Number(form.get("price")), recipientId: recipient._id, status: "idea", notes: "",
    }));
    setSaving(false);
    if (saved) setAdding(false);
  }

  return (
    <section className="rounded-2xl bg-white shadow-sm">
      <div className="px-4 pt-3 pb-4 sm:px-6 sm:pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={onBack} aria-label="Back to recipients"
              className="flex items-center justify-center size-11 -ml-3 shrink-0 text-holly rounded-full hover:bg-frost lg:hidden">
              <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-holly break-words">{recipient.name}</h2>
            <SantaBadge stage={recipient.santa} />
          </div>
          <button className="bg-cranberry text-white rounded-xl px-3 min-h-11 text-sm font-semibold shrink-0 hover:bg-cranberry-dark"
            aria-expanded={adding} onClick={() => setAdding(!adding)}>
            {adding ? "Cancel" : "+ Add idea"}
          </button>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-xs sm:text-sm mt-1" aria-live="polite">
          <strong className="text-holly">{giftCount(recipient)}</strong>
          <span className="text-silver">{recipient.ideas} {recipient.ideas === 1 ? "idea" : "ideas"} · {recipient.planned} planned · {recipient.purchased} purchased</span>
        </div>
        <div className="mt-3 rounded-xl bg-frost/60 px-3 py-2.5 text-sm">
          <div className="flex justify-between items-center gap-2">
            <InlineEdit label="Budget" value={String(recipient.budget)} numeric
              save={value => save(updateRecipient({ id: recipient._id, budget: Number(value) }))}>
              <span className="font-semibold">{money(recipient.budget)} budget</span>
              <span className="ml-2 text-silver text-xs underline">Edit</span>
            </InlineEdit>
            <span className={`text-right font-semibold ${available < -0.005 ? "text-cranberry" : "text-holly"}`}>
              {money(Math.abs(available))} {available < -0.005 ? "over" : "left"}
            </span>
          </div>
          <div className="flex items-center gap-x-4 gap-y-1 flex-wrap text-xs text-silver mt-1">
            <span>Spent <b className="text-holly">{money(recipient.spent)}</b></span>
            <span>Planned <b className="text-amber-800">{money(recipient.committed)}</b></span>
            {recipient.unpriced > 0 && <span>{recipient.unpriced} unpriced</span>}
          </div>
        </div>
        {adding && (
          <form className="grid grid-cols-[minmax(0,1fr)_90px] gap-2 mt-3" onSubmit={addGift}>
            <input required name="gift" autoFocus placeholder="Gift name" aria-label="Gift name" className="min-w-0 border border-frost rounded-lg px-2 py-2" />
            <input type="number" min="0" step="0.01" inputMode="decimal" name="price" placeholder="Price" aria-label="Price" className="min-w-0 border border-frost rounded-lg px-2 py-2" />
            <div className="flex gap-x-3 flex-wrap">
              <label className="flex items-center gap-1.5 text-sm"><input name="stocking" type="checkbox" className="size-4 accent-holly" />Stocking</label>
              <label className="flex items-center gap-1.5 text-sm"><input name="santa" type="checkbox" className="size-4 accent-cranberry" />Santa</label>
            </div>
            <button type="submit" disabled={saving} className="rounded-lg bg-holly text-white text-sm min-h-11">Save idea</button>
          </form>
        )}
      </div>
      {error && <p role="alert" className="text-cranberry px-4 pb-2 text-sm">Couldn’t save your changes. Please try again.</p>}
      {(["gifts", "stocking"] as const).map(key => {
        const group = recipient[key];
        if (group.items.length === 0) return null;
        return (
          <section key={key}>
            <div className="flex items-center justify-between bg-frost/60 px-4 sm:px-6 py-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-holly">{key === "gifts" ? "Gifts" : "Stocking"}</h3>
              <span className="text-xs text-silver">{group.purchased} of {group.itemCount} purchased{group.ideas > 0 && ` · ${group.ideas} ${group.ideas === 1 ? "idea" : "ideas"}`}</span>
            </div>
            <div className="divide-y divide-frost">
              {group.items.map(item => (
                <GiftCard key={item._id} item={item}
                  update={changes => save(updateItem({ id: item._id, ...changes }))}
                  remove={() => save(deleteItem({ id: item._id }))} />
              ))}
            </div>
          </section>
        );
      })}
      {!recipient.itemCount && !recipient.ideas && !adding && (
        <p className="px-4 py-10 text-center text-sm text-silver">No gifts yet. Add an idea to get started.</p>
      )}
      <div className="px-4 sm:px-6 border-t border-frost">
        <button className="min-h-11 text-xs text-silver hover:text-cranberry" onClick={async () => {
          if (confirm(`Delete ${recipient.name} and all their gifts?`) &&
              await save(deleteRecipient({ id: recipient._id }))) onBack();
        }}>Delete {recipient.name}</button>
      </div>
    </section>
  );
}

function GiftCard({item, update, remove}: {
  item: Gift;
  update: (changes: Changes) => Promise<boolean>;
  remove: () => void;
}) {
  const name = displayName(item.name);
  const stocking = isStocking(item.name);
  const santa = isSanta(item.name);
  const {stage, notes, delivery, wrapped} = tracking(item);
  const [expanded, setExpanded] = useState(false);
  const shipping = wrapped ? "Wrapped" : delivery === "inHand" ? "" : delivery;
  return (
    <article className="gift-row px-3 sm:px-4 py-1">
      <div className="gift-line">
        <div className="gift-name min-w-0">
          <InlineEdit label="Gift name" value={name} required
            save={value => update({name: taggedName(value, stocking, santa)})}>
            <span className="font-semibold text-[15px]">{name || "Name this gift"}</span>
          </InlineEdit>
          {shipping && <span className={`ml-1.5 text-[11px] capitalize ${delivery === "delayed" ? "text-cranberry" : "text-silver"}`}>{shipping}</span>}
        </div>
        <div className="gift-price">
          <InlineEdit label={`Price for ${name}`} value={item.cost ? String(item.cost) : ""} numeric
            save={value => update({cost: Number(value)})}>
            {item.cost ? <span className="text-sm tabular-nums">{money(item.cost)} {stage !== "bought" && <span className="text-xs text-silver">est.</span>}</span>
              : <span className="text-xs text-amber-800 underline underline-offset-2">Add price</span>}
          </InlineEdit>
        </div>
        <GiftStatus item={item} update={update} />
        <div className="gift-flags flex items-center gap-2 text-xs text-silver">
          <label className="flex gap-1 items-center min-h-10 has-checked:text-holly">
            <input type="checkbox" aria-label={`${name} stocking`} checked={stocking} className="size-3.5 accent-holly"
              onChange={e => update({name: taggedName(name, e.target.checked, santa)})} />
            Stocking
          </label>
          <label className="flex gap-1 items-center min-h-10 has-checked:text-cranberry has-checked:font-semibold">
            <input type="checkbox" aria-label={`${name} Santa`} checked={santa} className="size-3.5 accent-cranberry"
              onChange={e => update({name: taggedName(name, stocking, e.target.checked)})} />
            Santa
          </label>
        </div>
        <button className="gift-more flex justify-end items-center text-silver hover:text-holly h-9" type="button"
          aria-expanded={expanded} aria-label={`Details for ${name}`} onClick={() => setExpanded(!expanded)}>
          {notes && <span className="size-1.5 rounded-full bg-gold" aria-label="Has notes" />}
          <svg className={`size-4 ${expanded ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>
      {expanded && (
        <div className="rounded-lg bg-frost/50 px-3 py-1.5 mb-2">
          <DeliveryControls item={item} update={update} />
          <div className="flex items-center gap-3 text-sm text-silver">
            <div className="flex-1 min-w-0">
              <InlineEdit label={`Notes for ${name}`} value={notes}
                save={value => update(changeTracking(item, {notes: value}))}>
                {notes || "Add notes…"}
              </InlineEdit>
            </div>
            <button type="button" className="text-cranberry text-xs min-h-10" aria-label={`Delete ${name}`}
              onClick={() => { if (confirm(`Delete ${name}?`)) remove(); }}>Delete</button>
          </div>
        </div>
      )}
    </article>
  );
}

function InlineEdit({label, value, numeric, required, save, children}: {
  label: string;
  value: string;
  numeric?: boolean;
  required?: boolean;
  save: (value: string) => Promise<boolean>;
  children: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  if (!editing) return (
    <button type="button" aria-label={`Edit ${label} ${value}`} onClick={() => setEditing(true)}
      className="text-left hover:text-holly [overflow-wrap:anywhere] min-h-8 max-w-full">
      {children}
    </button>
  );
  return (
    <input autoFocus aria-label={label} defaultValue={value}
      type={numeric ? "number" : "text"} inputMode={numeric ? "decimal" : undefined}
      min={numeric ? 0 : undefined} step={numeric ? "0.01" : undefined}
      className={`rounded-lg border border-silver/50 px-2 py-1 text-base max-w-full min-w-0 ${numeric ? "w-20" : "w-full"}`}
      onFocus={e => e.currentTarget.select()}
      onKeyDown={e => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") { e.currentTarget.value = value; e.currentTarget.blur(); }
      }}
      onBlur={e => {
        const input = e.currentTarget;
        const next = input.value.trim();
        if (required && !next) {
          setEditing(false);
          return;
        }
        if (!input.validity.valid) {
          input.reportValidity();
          input.focus();
          return;
        }
        if (next !== value) void save(next);
        setEditing(false);
      }}
    />
  );
}
