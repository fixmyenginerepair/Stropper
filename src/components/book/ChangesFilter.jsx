import { todayISO } from '@/lib/datetime';

// Narrows the book to pieces added or edited since a day, for printing a supplement.
export default function ChangesFilter({ checked, onChecked, since, onSince }) {
  return (
    <div className="mt-4 border-t border-hair pt-4">
      <label className="flex items-start gap-2 text-[13px] font-semibold text-ink">
        <input
          type="checkbox"
          checked={checked}
          disabled={!since}
          onChange={(e) => onChecked(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#680000]"
        />
        Additions &amp; edits only
      </label>
      {checked && (
        <label className="ml-6 mt-2 block text-[12px] text-steel">
          Added or edited since
          <input
            type="date"
            value={since}
            max={todayISO()}
            onChange={(e) => onSince(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-hair bg-white px-3 text-sm text-ink focus:border-oxblood focus:outline-none"
          />
          <span className="mt-1.5 block">
            After printing, move this date up so the next supplement starts where this one ended.
          </span>
        </label>
      )}
    </div>
  );
}
