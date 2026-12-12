import { X } from 'lucide-react';
import { RARITY_BANDS, RARITY_LABELS } from '@/lib/archive';

// What is narrowing the results right now, each one removable on its own.
export default function ActiveFilters({ values, onRemove, onClear }) {
  const rarityLabel = values.rarity
    ? RARITY_BANDS.find((band) => band.key === values.rarity)?.label ||
      `${values.rarity} — ${RARITY_LABELS[values.rarity] || 'rating'}`
    : '';

  const chips = [
    values.q && { key: 'q', label: `“${values.q}”` },
    values.country && { key: 'country', label: values.country },
    values.type && { key: 'type', label: values.type },
    rarityLabel && { key: 'rarity', label: `Rarity ${rarityLabel}` },
    values.letter && { key: 'letter', label: `Starts with ${values.letter}` },
    values.collector && { key: 'collector', label: `Collector ${values.collector}` },
  ].filter(Boolean);

  if (!chips.length) return null;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-steel">
        Filtered by
      </span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemove(chip.key)}
          title={`Remove ${chip.label}`}
          className="flex items-center gap-1.5 rounded-full border border-oxblood/30 bg-oxblood/5 py-1 pl-3 pr-2 text-[13px] font-medium text-oxblood transition-colors hover:border-oxblood hover:bg-oxblood/10"
        >
          {chip.label}
          <X className="h-3.5 w-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="ml-1 text-[13px] font-medium text-steel underline decoration-steel/30 underline-offset-4 hover:text-oxblood"
      >
        Clear all
      </button>
    </div>
  );
}