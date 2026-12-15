import { todayISO } from '@/lib/datetime';

// What the book prints about a piece. A change to any of these means its page is out of date.
// Counts, prices paid and stories are not printed, so changing them does not mark a piece.
const PRINTED_FIELDS = [
  'name',
  'description',
  'manufacturer',
  'type',
  'country',
  'patent',
  'blade',
  'rarity',
  'value',
  'collection',
  'comment',
  'images',
];

const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');

/** True when a save changes something the book prints. */
export function changesThePage(patch, original) {
  return PRINTED_FIELDS.some((key) => key in patch && !same(patch[key], original?.[key]));
}

/** A new piece: dated today unless a date was typed in, and marked for the next printing. */
export function stampAddition(entityName, record) {
  if (entityName !== 'Sharpener') return record;
  return { ...record, added_date: record.added_date || todayISO(), edited_date: todayISO() };
}

/** An edited piece: marked for the next printing only when its printed page changes. */
export function stampEdit(entityName, patch, original) {
  if (entityName !== 'Sharpener' || !changesThePage(patch, original)) return patch;
  return { ...patch, edited_date: todayISO() };
}

/** Narrows any book search to the pieces added or edited on or after a day. */
export function onlyChangesSince(query, since) {
  const changed = { $or: [{ added_date: { $gte: since } }, { edited_date: { $gte: since } }] };
  return Object.keys(query).length ? { $and: [query, changed] } : changed;
}
