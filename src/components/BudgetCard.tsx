import { giftCount, money, type Summary } from "../gifts";

interface BudgetCardProps {
  totalBudget: number;
  totals: Summary;
  available: number;
  percentUtilized: number;
}

export function BudgetCard({ totalBudget, totals, available, percentUtilized }: BudgetCardProps) {
  const { committed: totalCommitted, spent: totalSpent } = totals;
  const spentPercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const committedPercent = totalBudget > 0 ? (totalCommitted / totalBudget) * 100 : 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm px-3 py-2.5 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-2 sm:gap-3">
        {/* Budget Header */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] sm:text-xs text-silver uppercase tracking-wide font-semibold">
              Total Budget
            </p>
            <p className="text-xl sm:text-3xl font-bold text-coal leading-tight">
              {money(totalBudget)}
            </p>
          </div>
          <div className="text-right">
            <span className={`text-sm sm:text-base font-semibold ${available >= 0 ? 'text-holly' : 'text-cranberry'}`}>
              {money(available)} Available
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="h-2 sm:h-3 bg-frost rounded-full overflow-hidden flex">
            {/* Spent portion (green) */}
            <div 
              className="h-full bg-holly transition-all duration-500"
              style={{ width: `${Math.min(spentPercent, 100)}%` }}
            />
            {/* Committed portion (amber) */}
            <div 
              className="h-full bg-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(0, Math.min(committedPercent, 100 - spentPercent))}%` }}
            />
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-x-3 sm:gap-x-5 gap-y-1 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-holly" />
            <span className="text-silver">Spent:</span>
            <span className="font-semibold text-coal">{money(totalSpent)}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="text-silver">Planned:</span>
            <span className="font-semibold text-coal">{money(totalCommitted)}</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 ml-auto">
            <span className="text-silver">{percentUtilized}% allocated</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 border-t border-frost pt-2 text-xs sm:text-sm" aria-live="polite">
          <strong className="text-holly">{giftCount(totals)}</strong>
          <span className="text-silver"><span className="hidden sm:inline">{totals.planned} planned · </span>{totals.ideas} {totals.ideas === 1 ? "idea" : "ideas"}</span>
          {totals.unpriced > 0 && <span className="text-amber-800 sm:ml-auto">{totals.unpriced} {totals.unpriced === 1 ? "gift needs" : "gifts need"} a price</span>}
        </div>
      </div>
    </div>
  );
}
