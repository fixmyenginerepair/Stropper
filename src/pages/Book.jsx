import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, Printer } from 'lucide-react';
import useIsAdmin from '@/lib/useIsAdmin';
import { base44 } from '@/api/base44Client';
import FilterPanel from '@/components/browse/FilterPanel';
import BookEntry from '@/components/book/BookEntry';
import BookCover from '@/components/book/BookCover';
import ClassicBook from '@/components/book/ClassicBook';
import ChangesFilter from '@/components/book/ChangesFilter';
import { buildSearchQuery, readFilters } from '@/lib/filters';
import { onlyChangesSince } from '@/lib/bookChanges';
import useChangesSince from '@/lib/useChangesSince';
import { formatDate } from '@/lib/datetime';

// Printing the book is for admins only.
export default function Book() {
  const isAdmin = useIsAdmin();
  if (isAdmin === undefined) {
    return <div className="archive-container py-24 text-center text-steel">Checking your access…</div>;
  }
  if (!isAdmin) {
    return (
      <div className="archive-container py-24">
        <div className="mx-auto max-w-md rounded-[10px] border border-hair bg-white p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-oxblood" />
          <h1 className="mt-4 font-heading text-2xl font-bold text-ink">The Book</h1>
          <p className="mt-2 text-[15px] text-steel">Printing the archive as a book is available to the site admins.</p>
          <Link
            to={`/login?returnTo=${encodeURIComponent('/admin?tab=book')}`}
            className="mt-6 inline-block rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white"
          >
            Admin sign in
          </Link>
        </div>
      </div>
    );
  }
  return <BookBuilder />;
}

function BookBuilder() {
  const [searchParams] = useSearchParams();
  const idsParam = searchParams.get('ids');
  const ids = idsParam ? idsParam.split(',').filter(Boolean) : [];

  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [scope, setScope] = useState(() => {
    if (ids.length) return 'selection';
    return searchParams.get('scope') === 'all' ? 'all' : 'filters';
  });
  const [layout, setLayout] = useState(() => {
    const l = searchParams.get('layout');
    return l === 'full' || l === 'compact' ? l : 'classic';
  });
  const [allPictures, setAllPictures] = useState(true);
  const [changesOnly, setChangesOnly] = useState(false);
  const [since, saveSince] = useChangesSince();
  // Empty unless the book is limited to additions and edits.
  const changedSince = changesOnly ? since : '';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const queryForThisBook = async () => {
      if (scope === 'selection' && ids.length) return { id: { $in: ids } };
      if (scope === 'all') return {};
      return buildSearchQuery(filters);
    };

    // Page through every match so "The entire archive" includes all of it.
    const fetchAll = async () => {
      const base = await queryForThisBook();
      const query = changedSince ? onlyChangesSince(base, changedSince) : base;
      let all = [];
      let cursor;
      do {
        const page = await base44.entities.Sharpener.filter(query, {
          sort: 'name',
          limit: 200,
          ...(cursor ? { cursor } : {}),
        });
        all = all.concat(page.items || []);
        cursor = page.has_more ? page.next_cursor : null;
      } while (cursor && !cancelled);
      return all;
    };

    fetchAll().then((all) => {
      if (cancelled) return;
      setItems(all);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [scope, idsParam, JSON.stringify(filters), changedSince]);

  const print = () => window.print();

  // The cover's "Contents:" line, as Dad's code built it from the search choices.
  const searchContents =
    scope === 'all'
      ? 'A-Z'
      : scope === 'selection'
        ? 'Selected entries'
        : [filters.q, filters.letter, filters.country, filters.type, filters.collector, filters.updated && `Added in the last ${filters.updated} days`]
            .filter(Boolean)
            .join('  ') || 'A-Z';
  const contents = changedSince
    ? `${searchContents === 'A-Z' ? '' : `${searchContents} — `}Additions & edits since ${formatDate(changedSince)}`
    : searchContents;

  return (
    <div className="archive-container py-12 lg:py-16">
      <header className="max-w-2xl print:hidden">
        <p className="eyebrow text-oxblood">The book</p>
        <h1 className="mt-3 font-heading text-3xl font-bold text-ink sm:text-[2.6rem]">
          Build your own book
        </h1>
        <p className="mt-3 text-[16px] text-steel">
          Choose the whole archive or narrow it with filters, then print — or save as PDF — from
          your browser.
        </p>
      </header>

      <div className="mt-9 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[280px_minmax(0,1fr)] print:block">
        <aside className="min-w-0 space-y-4 print:hidden lg:sticky lg:top-[104px] lg:self-start">
          <div className="rounded-[10px] border border-hair bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-ink">What to include</h2>
            {ids.length > 0 && (
              <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
                <input
                  type="radio"
                  name="scope"
                  checked={scope === 'selection'}
                  onChange={() => setScope('selection')}
                  className="h-4 w-4 accent-[#680000]"
                />
                My book selection ({ids.length})
              </label>
            )}
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input
                type="radio"
                name="scope"
                checked={scope === 'all'}
                onChange={() => setScope('all')}
                className="h-4 w-4 accent-[#680000]"
              />
              The entire archive
            </label>
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input
                type="radio"
                name="scope"
                checked={scope === 'filters'}
                onChange={() => setScope('filters')}
                className="h-4 w-4 accent-[#680000]"
              />
              Only the filters below
            </label>
            <ChangesFilter
              checked={changesOnly}
              onChecked={(on) => {
                setChangesOnly(on);
                if (on) saveSince(since);
              }}
              since={since}
              onSince={saveSince}
            />
          </div>

          <div className="rounded-[10px] border border-hair bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-ink">Page layout</h2>
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input
                type="radio"
                name="layout"
                checked={layout === 'classic'}
                onChange={() => setLayout('classic')}
                className="h-4 w-4 accent-[#680000]"
              />
              Tom's original — Pictorial Encyclopedia
            </label>
            {layout === 'classic' && (
              <label className="ml-6 mt-2 flex items-center gap-2 text-[12px] text-steel">
                <input
                  type="checkbox"
                  checked={allPictures}
                  onChange={(e) => setAllPictures(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#680000]"
                />
                Every picture of each piece (up to 4)
              </label>
            )}
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input
                type="radio"
                name="layout"
                checked={layout === 'compact'}
                onChange={() => setLayout('compact')}
                className="h-4 w-4 accent-[#680000]"
              />
              Compact — several sharpeners per page
            </label>
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input
                type="radio"
                name="layout"
                checked={layout === 'full'}
                onChange={() => setLayout('full')}
                className="h-4 w-4 accent-[#680000]"
              />
              Full — one sharpener per page
            </label>
          </div>

          {scope === 'filters' && (
            <FilterPanel
              values={filters}
              onApply={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onClear={() =>
                setFilters({
                  q: '',
                  letter: '',
                  country: '',
                  type: '',
                  rarity: '',
                  collector: '',
                  updated: '',
                  sort: 'name',
                  page: 1,
                })
              }
            />
          )}
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 border-b border-hair pb-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <p className="text-[15px] text-ink">
              <span className="font-semibold">{loading ? '…' : items.length}</span> entries in this
              book
            </p>
            {layout !== 'classic' && (
            <button
              onClick={print}
              disabled={loading || items.length === 0}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-oxblood px-5 text-sm font-semibold text-white transition-colors hover:bg-oxblood-dark disabled:opacity-50 sm:w-auto"
            >
              <Printer className="h-4 w-4" /> Build the PDF
            </button>
            )}
          </div>

          <div className="mt-6 space-y-5">
            {layout !== 'classic' && <BookCover count={items.length} />}

            {loading ? (
              <p className="rounded-[10px] border border-hair bg-white p-10 text-center text-sm text-steel">
                Gathering the archive…
              </p>
            ) : items.length === 0 ? (
              <p className="rounded-[10px] border border-hair bg-white p-10 text-center text-sm text-steel">
                {changedSince
                  ? `Nothing here has been added or edited since ${formatDate(changedSince)}.`
                  : 'No sharpeners match these filters.'}
              </p>
            ) : layout === 'classic' ? (
              <ClassicBook items={items} contents={contents} allPictures={allPictures} />
            ) : (
              <div
                className={
                  layout === 'compact'
                    ? 'book-grid grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2'
                    : 'book-list space-y-5'
                }
              >
                {items.map((sharpener, index) => (
                  <BookEntry
                    key={sharpener.id}
                    sharpener={sharpener}
                    index={index + 1}
                    compact={layout === 'compact'}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}