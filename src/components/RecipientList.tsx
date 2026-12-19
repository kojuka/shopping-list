import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

import { SantaBadge } from "./SantaBadge";
import { recipientBudget, type Stage, type Summary } from "../gifts";

interface Recipient extends Summary {
  _id: Id<"recipients">;
  name: string;
  budget: number;
  gifts: Summary;
  stocking: Summary;
  santa?: Stage;
}

interface RecipientListProps {
  recipients: Recipient[];
  selectedId: Id<"recipients"> | null;
  onSelect: (id: Id<"recipients">) => void;
}

export function RecipientList({ recipients, selectedId, onSelect }: RecipientListProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBudget, setNewBudget] = useState("");
  
  const createRecipient = useMutation(api.recipients.create);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    
    await createRecipient({
      name: newName.trim(),
      budget: parseFloat(newBudget) || 0,
    });
    
    setNewName("");
    setNewBudget("");
    setShowAddForm(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm p-2 sm:p-3">
      <div className="flex items-center justify-between mb-0.5 px-2.5">
        <h2 className="text-xs text-silver uppercase tracking-wide font-semibold">Recipients</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-sm text-holly hover:text-holly-light active:text-holly-light transition-colors font-medium"
        >
          {showAddForm ? "Cancel" : "+ Add"}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAdd} className="mb-4 p-3 bg-frost rounded-xl space-y-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name (e.g. Mom, Kids)"
            className="w-full px-4 py-3 rounded-xl border border-white focus:border-holly outline-none text-base"
            autoFocus
          />
          <input
            type="number"
            inputMode="decimal"
            value={newBudget}
            onChange={(e) => setNewBudget(e.target.value)}
            placeholder="Budget"
            className="w-full px-4 py-3 rounded-xl border border-white focus:border-holly outline-none text-base"
          />
          <button
            type="submit"
            className="w-full py-3 bg-holly text-white rounded-xl text-base font-medium hover:bg-holly-light active:bg-holly-light transition-colors"
          >
            Add Recipient
          </button>
        </form>
      )}

      <div>
        {recipients.length > 0 && (
          <div className="grid grid-cols-[1fr_52px_64px] items-end box-border px-2.5 pb-1.5 text-[11px] font-medium text-silver text-center">
            <span className="text-left">Spent / budget</span>
            <span>Gifts</span>
            <span>Stocking</span>
          </div>
        )}
        {recipients.map((recipient) => {
          const budget = recipientBudget(recipient);
          const selected = selectedId === recipient._id;
          return (
            <button
              key={recipient._id}
              type="button"
              onClick={() => onSelect(recipient._id)}
              className={`grid grid-cols-[minmax(0,1fr)_52px_64px] items-center w-full py-2 px-2.5 border-t border-frost text-left hover:bg-frost active:bg-frost ${
                selected ? "lg:rounded-xl lg:border-transparent lg:bg-cranberry lg:text-white" : ""
              }`}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-x-1.5 flex-wrap">
                  <span className="font-semibold text-[15px] leading-5 break-words">{recipient.name}</span>
                  <SantaBadge stage={recipient.santa} />
                </span>
                <span className="flex flex-wrap gap-x-2 text-xs tabular-nums">
                  <span className={`whitespace-nowrap ${budget.overspent ? "text-cranberry font-semibold" : "text-silver"} ${selected ? "lg:text-white/90" : ""}`}>
                    <span className="sr-only">Spent / budget </span>{budget.spending}
                  </span>
                  {budget.planned && (
                    <span className={`whitespace-nowrap text-amber-800 ${selected ? "lg:text-amber-100" : ""}`}>
                      {budget.planned}
                    </span>
                  )}
                </span>
              </span>
              {(["gifts", "stocking"] as const).map(key => {
                const group = recipient[key];
                const done = group.itemCount > 0 && group.purchased === group.itemCount;
                return (
                  <span key={key} className="text-center text-sm tabular-nums">
                    <span className="sr-only">{key} purchased </span>
                    <span className={`inline-block px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                      done ? "text-holly bg-emerald-50 font-semibold" : "font-medium"
                    } ${selected && done ? "lg:bg-white/20 lg:text-white" : ""}`}>
                      {group.purchased}<span className="opacity-60"> / </span>{group.itemCount}
                    </span>
                  </span>
                );
              })}
            </button>
          );
        })}

        {recipients.length === 0 && !showAddForm && (
          <div className="text-center py-8">
            <p className="text-silver text-sm mb-3">
              No recipients yet
            </p>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-6 py-3 bg-holly text-white rounded-xl text-sm font-medium"
            >
              Add Your First Recipient
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
