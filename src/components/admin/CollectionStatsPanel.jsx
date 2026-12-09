import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { limited } from '@/lib/limited';
import { copiesOf, FOUNDER_COLLECTION } from '@/lib/collectionCounts';
import { priceToday, NOW_YEAR } from '@/lib/inflation';
import { sharpenerPath } from '@/lib/slugs';

const FIELDS = ['name', 'type', 'legacy_id', 'collection', 'copies', 'cost1', 'cost2', 'cost3', 'value', 'value_low', 'value_high', 'added_date'];
const num = (n) => (Number(n) > 0 ? Number(n) : 0);
const money = (n) => `$${Math.round(n || 0).toLocaleString('en-US')}`;
const money2 = (n) => `$${(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const count = (n) => Number(n || 0).toLocaleString();
const signed = (n) => `${n >= 0 ? '+' : '−'}${money(Math.abs(n))}`;
const yearOf = (d) => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null);

// One row per piece with everything the statistics need.
function enrich(r) {
  const copies = copiesOf(r);
  const paid = num(r.cost1) + num(r.cost2) + num(r.cost3);
  const year = yearOf(r.added_date);
  const today = paid && year ? priceToday(paid, 'USD', Math.min(year, NOW_YEAR)) ?? paid : paid;
  return {
    ...r,
    copies,
    paid,
    year,
    paidToday: today,
    worth: num(r.value) * copies,
    low: num(r.value_low) * copies,
    high: num(r.value_high) * copies,
    researched: num(r.value_low) > 0 || num(r.value_high) > 0,
  };
}

function sum(rows, key) {
  return rows.reduce((s, r) => s + (r[key] || 0), 0);
}

function group(rows, keyFn) {
  const map = new Map();
  rows.forEach((r) => {
    const k = keyFn(r);
    const g = map.get(k) || { key: k, pieces: 0, copies: 0, paid: 0, worth: 0, paidToday: 0 };
    g.pieces += 1;
    g.copies += r.copies;
    g.paid += r.paid;
    g.worth += r.worth;
    g.paidToday += r.paidToday;
    map.set(k, g);
  });
  return [...map.values()];
}

export default function CollectionStatsPanel() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [owner, setOwner] = useState(FOUNDER_COLLECTION);
  const [byYearOpen, setByYearOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let all = [];
        let cursor;
        do {
          const page = await limited(() =>
            base44.entities.Sharpener.filter({}, { sort: 'name', limit: 200, fields: FIELDS, ...(cursor ? { cursor } : {}) })
          );
          all = all.concat(page.items || []);
          cursor = page.has_more ? page.next_cursor : null;
        } while (cursor && !cancelled);
        if (!cancelled) setRows(all.map(enrich));
      } catch {
        if (!cancelled) setError('Could not load the collection. Refresh to try again.');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const owners = useMemo(() => [...new Set((rows || []).map((r) => r.collection).filter(Boolean))].sort(), [rows]);

  const s = useMemo(() => {
    const scoped = (rows || []).filter((r) => !owner || r.collection === owner);
    const held = scoped.filter((r) => r.copies > 0);
    const gone = scoped.filter((r) => r.copies === 0);
    const paid = sum(held, 'paid');
    const worth = sum(held, 'worth');
    const researched = held.filter((r) => r.researched);
    return {
      held,
      pieces: held.length,
      copies: sum(held, 'copies'),
      paid,
      paidToday: sum(held, 'paidToday'),
      worth,
      gain: worth - paid,
      priced: held.filter((r) => r.paid > 0).length,
      unpriced: held.filter((r) => r.paid === 0).length,
      valued: held.filter((r) => r.worth > 0).length,
      researched: researched.length,
      low: sum(researched, 'low'),
      high: sum(researched, 'high'),
      gone: gone.length,
      gonePaid: sum(gone, 'paid'),
      dated: held.filter((r) => r.year).length,
      types: group(held, (r) => r.type || 'Unknown').sort((a, b) => b.paid - a.paid),
      years: group(held, (r) => r.year || 'No date').sort((a, b) => (a.key === 'No date' ? 1 : b.key === 'No date' ? -1 : b.key - a.key)),
      top: [...held].sort((a, b) => b.paid - a.paid).slice(0, 15),
    };
  }, [rows, owner]);

  if (error) return <p className="rounded-[10px] border border-hair bg-white p-6 text-oxblood">{error}</p>;
  if (!rows) return <p className="rounded-[10px] border border-hair bg-white p-6 text-center text-steel">Adding up the whole collection…</p>;

  const tile = (label, value, note, tone) => (
    <div className="rounded-[10px] border border-hair bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-steel">{label}</p>
      <p className={`mt-2 font-heading text-3xl font-bold ${tone || 'text-ink'}`}>{value}</p>
      {note && <p className="mt-1 text-[12.5px] text-steel">{note}</p>}
    </div>
  );

  const thc = 'px-4 py-2 text-right';
  const tdc = 'px-4 py-2 text-right tabular-nums';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-steel">
          Private to admins. Counts every piece with a count of 1 or more; price paid comes from the old stropper.com database.
        </p>
        {owners.length > 1 && (
          <select value={owner} onChange={(e) => setOwner(e.target.value)} className="rounded-lg border border-hair bg-white px-3 py-2 text-sm">
            <option value="">All collections</option>
            {owners.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tile('Actual cost', money(s.paid), `What was paid · ${count(s.priced)} pieces priced, ${count(s.unpriced)} with no price`)}
        {tile('Worth today', money(s.worth), `Estimated value × count · ${count(s.valued)} pieces valued`)}
        {tile('Gain / loss', signed(s.gain), s.paid ? `${((s.gain / s.paid) * 100).toFixed(1)}% on the cost` : null, s.gain >= 0 ? 'text-ink' : 'text-oxblood')}
        {tile(`Cost in ${NOW_YEAR} dollars`, money(s.paidToday), 'Price paid adjusted for inflation from the year it was added')}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tile('Pieces', count(s.pieces), `${count(s.copies)} counting duplicates`)}
        {tile('Average paid', s.priced ? money2(s.paid / s.priced) : '—', 'Per priced piece')}
        {tile('Researched range', s.researched ? `${money(s.low)}–${money(s.high)}` : '—', `${count(s.researched)} pieces with a researched low/high price`)}
        {tile('Count 0 (not held)', count(s.gone), s.gonePaid ? `${money(s.gonePaid)} paid, left out of the totals` : 'Left out of the totals')}
      </div>

      <p className="mt-4 rounded-[10px] border border-hair bg-frost/60 px-4 py-3 text-[13px] text-steel">
        <span className="font-semibold text-ink">About “worth today”:</span> it adds up each piece’s Estimated value field. Most of those
        values were filled in from the average price paid, so worth and cost start out close. As you enter current market
        values (or a researched low/high range) on a piece, these totals update on their own.
      </p>

      <h2 className="mt-8 font-heading text-lg font-bold text-ink">By type</h2>
      <div className="mt-3 overflow-x-auto rounded-[10px] border border-hair bg-white">
        <table className="w-full text-[14px]">
          <thead className="bg-frost text-left text-[11px] uppercase tracking-[0.12em] text-steel">
            <tr>
              <th className="px-4 py-2">Type</th>
              <th className={thc}>Pieces</th>
              <th className={thc}>Count</th>
              <th className={thc}>Actual cost</th>
              <th className={thc}>Worth today</th>
              <th className={thc}>Gain / loss</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hair">
            {s.types.map((t) => (
              <tr key={t.key}>
                <td className="px-4 py-2 text-ink">{t.key}</td>
                <td className={tdc}>{count(t.pieces)}</td>
                <td className={tdc}>{count(t.copies)}</td>
                <td className={`${tdc} font-semibold text-ink`}>{money(t.paid)}</td>
                <td className={tdc}>{money(t.worth)}</td>
                <td className={`${tdc} ${t.worth - t.paid < 0 ? 'text-oxblood' : 'text-steel'}`}>{signed(t.worth - t.paid)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-hair bg-frost/60 font-semibold text-ink">
            <tr>
              <td className="px-4 py-2">Total</td>
              <td className={tdc}>{count(s.pieces)}</td>
              <td className={tdc}>{count(s.copies)}</td>
              <td className={tdc}>{money(s.paid)}</td>
              <td className={tdc}>{money(s.worth)}</td>
              <td className={tdc}>{signed(s.gain)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <h2 className="mt-8 font-heading text-lg font-bold text-ink">By year added</h2>
      <p className="mt-1 text-[13px] text-steel">{count(s.dated)} of {count(s.pieces)} pieces have the date they were added on the old site.</p>
      <div className="mt-3 overflow-x-auto rounded-[10px] border border-hair bg-white">
        <table className="w-full text-[14px]">
          <thead className="bg-frost text-left text-[11px] uppercase tracking-[0.12em] text-steel">
            <tr>
              <th className="px-4 py-2">Year</th>
              <th className={thc}>Pieces added</th>
              <th className={thc}>Actual cost</th>
              <th className={thc}>In {NOW_YEAR} dollars</th>
              <th className={thc}>Worth today</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hair">
            {(byYearOpen ? s.years : s.years.slice(0, 10)).map((y) => (
              <tr key={y.key}>
                <td className="px-4 py-2 text-ink">{y.key}</td>
                <td className={tdc}>{count(y.pieces)}</td>
                <td className={`${tdc} font-semibold text-ink`}>{money(y.paid)}</td>
                <td className={tdc}>{money(y.paidToday)}</td>
                <td className={tdc}>{money(y.worth)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {s.years.length > 10 && (
        <button onClick={() => setByYearOpen((o) => !o)} className="mt-2 text-[13px] font-semibold text-oxblood hover:underline">
          {byYearOpen ? 'Show fewer years' : `Show all ${s.years.length} years`}
        </button>
      )}

      <h2 className="mt-8 font-heading text-lg font-bold text-ink">Most paid for</h2>
      <div className="mt-3 overflow-x-auto rounded-[10px] border border-hair bg-white">
        <table className="w-full text-[14px]">
          <thead className="bg-frost text-left text-[11px] uppercase tracking-[0.12em] text-steel">
            <tr>
              <th className="px-4 py-2">Old ID</th>
              <th className="px-4 py-2">Piece</th>
              <th className="px-4 py-2">Added</th>
              <th className={thc}>Count</th>
              <th className={thc}>Actual cost</th>
              <th className={thc}>Worth today</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hair">
            {s.top.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2 tabular-nums text-steel">{r.legacy_id ?? ''}</td>
                <td className="px-4 py-2"><Link to={sharpenerPath(r)} className="text-ink hover:text-oxblood">{r.name}</Link></td>
                <td className="px-4 py-2 text-steel">{r.added_date || '—'}</td>
                <td className={tdc}>{r.copies}</td>
                <td className={`${tdc} font-semibold text-ink`}>{money2(r.paid)}</td>
                <td className={tdc}>{r.worth ? money2(r.worth) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
