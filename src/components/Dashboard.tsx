import { useMemo, useState } from "react";
import { useQueries, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { groupGifts, summarize, type Gift } from "../gifts";
import type { Id } from "../../convex/_generated/dataModel";
import { Header } from "./Header";
import { BudgetCard } from "./BudgetCard";
import { RecipientList } from "./RecipientList";
import { GiftList } from "./GiftList";

export function Dashboard() {
  const people = useQuery(api.recipients.list);
  // Derive counts and dollars from the same live items. In particular, a
  // delivery delay must never release funds for a purchase already made.
  const queries = useMemo(() => Object.fromEntries((people ?? []).map(({ _id }) => [
    _id, { query: api.items.listByRecipient, args: { recipientId: _id } },
  ])), [people]);
  const results: Record<string, Gift[] | Error | undefined> = useQueries(queries);
  const [selectedRecipientId, setSelectedRecipientId] = useState<Id<"recipients"> | null>(null);
  const [showRecipientList, setShowRecipientList] = useState(true);

  // On mobile, when a recipient is selected, hide the list
  const handleSelectRecipient = (id: Id<"recipients">) => {
    setSelectedRecipientId(id);
    setShowRecipientList(false);
    window.scrollTo(0, 0);
  };

  if (Object.values(results).some(result => result instanceof Error)) {
    return <p role="alert" className="p-8 text-center">Couldn’t load the gifts. Please reload the page.</p>;
  }
  if (!people || people.some(r => !results[r._id])) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-holly border-t-transparent"></div>
      </div>
    );
  }

  const recipients = people.map(person => {
    const items = results[person._id] as Gift[];
    return { ...person, items, ...summarize(items), ...groupGifts(items) };
  });
  const selectedRecipient = recipients.find(r => r._id === selectedRecipientId) ?? recipients[0];
  const totalBudget = recipients.reduce((sum, r) => sum + Math.round(r.budget * 100), 0) / 100;
  const totals = summarize(recipients.flatMap(r => r.items));
  const allocated = totals.committed + totals.spent;
  const available = Math.round((totalBudget - allocated) * 100) / 100;

  return (
    <div className="min-h-screen pb-6">
      <Header remaining={available} />
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-6">
        <div className={showRecipientList ? "" : "hidden lg:block"}>
          <BudgetCard
            totalBudget={totalBudget}
            totals={totals}
            available={available}
            percentUtilized={totalBudget > 0 ? Math.round(allocated / totalBudget * 100) : 0}
          />
        </div>

        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:mt-5 ${showRecipientList ? "mt-3" : ""}`}>
          {/* Mobile: Show either list or detail */}
          {/* Desktop: Show both side by side */}
          <div className={`lg:col-span-4 ${!showRecipientList ? 'hidden lg:block' : ''}`}>
            <RecipientList
              recipients={recipients}
              selectedId={selectedRecipient?._id ?? null}
              onSelect={handleSelectRecipient}
            />
          </div>
          
          <div className={`lg:col-span-8 ${showRecipientList && recipients.length > 0 ? 'hidden lg:block' : ''}`}>
            {selectedRecipient ? (
              <GiftList
                key={selectedRecipient._id}
                recipient={selectedRecipient}
                onBack={() => { setShowRecipientList(true); window.scrollTo(0, 0); }}
              />
            ) : (
              <div className="bg-white rounded-2xl shadow-sm p-8 sm:p-12 text-center">
                <p className="text-silver">Add a recipient to get started</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
