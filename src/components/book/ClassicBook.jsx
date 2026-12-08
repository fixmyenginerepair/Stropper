import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import {
  FIRST_CATALOGUE_PAGE,
  LINE_H,
  LINE_W,
  PAGE_H,
  PAGE_W,
  layoutClassicBook,
} from '@/components/book/classicLayout';

const FONT = 'Helvetica, Arial, sans-serif';
const RED = 'rgb(126,34,14)';
const GREY = 'rgb(181,181,178)';
const mm = (v) => `${v}mm`;

// Dad's FPDF pages were A4 (210 x 297 mm). We print on Letter, so his drawing is centred on the
// sheet: equal left/right margins on every page, and the cover frame centred top-to-bottom too.
const A4_W = 210;
const X_SHIFT = (PAGE_W - A4_W) / 2;
const COVER_FRAME = { top: 39, height: 232 };
const COVER_Y_SHIFT = (PAGE_H - COVER_FRAME.height) / 2 - COVER_FRAME.top;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Dad's date("j F Y") -> "8 December 2026"
const longDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

// Print rules for this book only: Letter paper, no browser margins (the pages carry Dad's
// margins), only the book is printed and every page breaks cleanly for double-sided printing.
const PRINT_CSS = `
.classic-print { display: none; }
@media print {
  @page { size: letter; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  #root { display: none !important; }
  .classic-print { display: block !important; }
  .classic-page { break-after: page; page-break-after: always; box-shadow: none !important; }
  .classic-page:last-child { break-after: auto; page-break-after: auto; }
  .classic-page, .classic-page * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
}`;

function Page({ number, children, offsetY = 0 }) {
  return (
    <div
      className="classic-page relative overflow-hidden bg-white text-black"
      style={{ width: mm(PAGE_W), height: mm(PAGE_H), fontFamily: FONT }}
    >
      <div className="absolute" style={{ left: mm(X_SHIFT), top: mm(offsetY), width: mm(A4_W), height: mm(PAGE_H) }}>
        {children}
      </div>
      {number > 1 && (
        <div
          className="absolute inset-x-0 text-center italic"
          style={{ top: mm(PAGE_H - 10), height: mm(10), lineHeight: mm(10), fontSize: '8pt' }}
        >
          {number}
        </div>
      )}
    </div>
  );
}

const Box = ({ x, y, w, h, fill, color = 'rgb(204,204,204)', width = 0.5, children, style }) => (
  <div
    className="absolute"
    style={{
      left: mm(x),
      top: mm(y),
      width: mm(w),
      height: mm(h),
      background: fill || 'transparent',
      // A solid shadow inset paints the grey even when the browser drops background colours.
      boxShadow: fill ? `inset 0 0 0 200mm ${fill}` : undefined,
      outline: `${mm(width)} solid ${color}`,
      outlineOffset: `-${mm(width / 2)}`,
      ...style,
    }}
  >
    {children}
  </div>
);

function Cover({ coverImages, contents, date, author, originalDate }) {
  const titleLine = (text, h) => (
    <div style={{ height: mm(h), lineHeight: mm(h) }}>{text}</div>
  );
  return (
    <Page number={1} offsetY={COVER_Y_SHIFT}>
      <Box x={19} y={39} w={172} h={232} color="rgb(153,153,153)" />
      <Box x={20} y={40} w={170} h={90} fill={GREY}>
        <div className="text-center font-bold" style={{ color: RED, fontSize: '40pt' }}>
          {titleLine('Pictorial Encyclopedia', 25)}
          {titleLine('of', 15)}
          {titleLine('Stroppers', 25)}
          {titleLine('A - Z', 25)}
        </div>
      </Box>
      {[20, 77, 134].map((x, k) => (
        <Box key={x} x={x} y={131} w={56} h={56}>
          {coverImages[k] && (
            <img src={coverImages[k]} alt="" className="h-full w-full object-contain" />
          )}
        </Box>
      ))}
      <Box x={20} y={188} w={170} h={50} fill={GREY}>
        <div
          className="flex h-full items-center justify-center px-4 text-center font-bold"
          style={{ color: RED, fontSize: '16pt' }}
        >
          Contents: {contents}
        </div>
      </Box>
      <Box x={20} y={239} w={170} h={20}>
        <div className="flex h-full flex-col items-center justify-center" style={{ fontSize: '10pt', lineHeight: 1.25 }}>
          {(author || originalDate) && (
            <div className="font-bold" style={{ fontSize: '11pt' }}>
              {author}{author && originalDate ? ' · ' : ''}{originalDate && `Original edition ${longDate(originalDate)}`}
            </div>
          )}
          <div>www.stropper.com and www.shaveworld.org</div>
        </div>
      </Box>
      <Box x={20} y={260} w={170} h={10}>
        <div className="flex h-full items-center justify-center" style={{ fontSize: '10pt' }}>
          {longDate(date)}
        </div>
      </Box>
    </Page>
  );
}

const At = ({ y, x = 20, children, style }) => (
  <div className="absolute" style={{ left: mm(x), top: mm(y), right: mm(10), fontSize: '12pt', ...style }}>
    {children}
  </div>
);

function Copyright({ author, originalDate }) {
  return (
    <Page number={2}>
      <At y={70} style={{ lineHeight: mm(4) }}>
        No part of this book may be reproduced, scanned, or distributed in any printed or electronic form
        without permission of the author.
      </At>
      <At y={110}>Published from Stropper.com</At>
      <At y={130}>Copyright © {originalDate ? originalDate.slice(0, 4) : '2024'} {author || 'Thomas Willard'}</At>
      <At y={150}>ISBN</At>
      <At y={258}>Layout and Design by: Tom Willard (tom@stropper.com)</At>
    </Page>
  );
}

const PREFACE = [
  [20, 'Preface', 'This book represents my collection and the result of 40 plus years of collecting razor sharpeners/stroppers.  The first sharpener I found was at a flea market.  It was a Kriss Kross.  Being an engineer, the mechanical nature of its operation got my immediate attention.  This started my passion and led to a collection of 2076 different models/variations.  This book contains 2822 illustrations.  Future supplements are planned for items, after the publication of this book.'],
  [58, 'Acknowledgments', 'Thanks to Robert Bichon, Martin Elshoff, Guenther Janisch, Bruno Lacoste, Robert Latham, Wilhelm Neubert, Thomas Ohorn, Don Perkins, Robert Waits, Aart Roelandt, Jerry Rosenthal, and Alan Zimmer for support and inspiration.'],
  [88, 'About The Book', 'The entries are organized alphabetically (A-Z).  The book is automatically formatted from the online database that supports www.stropper.com and www.shaveworld.org.  Books of this type often contain a price guide or rarity assessment.  It is believed that such information is too subjective to be accurate and is omitted.'],
  [122, 'About Razor Sharpeners', 'I would have never dreamed there were so many ways to sharpen a razor blade.  These range from using leather, steel, glass, bakelite and etc. to magnetic fields.  All are used to correct microscopic imperfections of a razor blade.  Types range from simple blade holders to complicated mechanical devices to magnets.  They may be manual or electric.\n\nMicroscopically, razor blades have minute teeth like a saw blade.   Dull blades have inclinations/projections to these teeth that cause pulling, when hair enters the spaces between the teeth.  Stropping a blade realigns this unevenness to a degree that renders the edge sharp by drawing into line these projections at the microscopic level.  Stropping with leather, steel, glass or other smooth surface or placing the blade in a magnetic field readily accomplishes this realignment.\n\nAs a result of searching United States Patents, the earliest patent found for a razor strop with a handle was dated 1839; the earliest patent found that used cylindrical rollers was dated 1877; and the earliest patent found that used magnetism was dated 1902.  Even with significant improvements in blade technology, razor sharpeners are still manufactured today.'],
  [200, 'Websites', 'To research razor sharpeners by name or description words, type, country, or collector’s name, use www.stropper.com and www.shaveworld.org.  For example, all electric sharpeners can be selected by entering “electric” as the type.  Also, a searchable patent database with links to the US and European Patent Offices is available to research patent information.'],
  [234, 'Wanted', 'I am interested in any type of razor sharpener.  Please provide any information and illustrations of razor sharpeners not included in this book.  They will be included in the above mentioned websites and future supplements.  Feel free to contact me at the following:\n\nTom Willard - 188 W Harborview Rd., Santa Rosa Beach, FL 32459\nEmail: tom@stropper.com\nPhone: 334-799-4893'],
];

function Preface() {
  return (
    <Page number={3}>
      {PREFACE.map(([y, heading, body]) => (
        <At key={heading} y={y} x={10} style={{ lineHeight: mm(4) }}>
          <div className="text-center font-bold">{heading}</div>
          <div className="whitespace-pre-line">{body}</div>
        </At>
      ))}
    </Page>
  );
}

function CataloguePage({ number, entries }) {
  return (
    <Page number={number}>
      {entries.map((e, k) => (
        <div key={k}>
          <img
            src={e.url}
            alt=""
            className="absolute"
            style={{ left: mm(e.x), top: mm(e.y), width: mm(e.w), height: mm(e.h) }}
          />
          <div
            className="absolute"
            style={{ left: mm(e.x), top: mm(e.textY), width: mm(LINE_W), fontSize: '8pt', lineHeight: mm(LINE_H) }}
          >
            {e.caption.map((f, i) => (
              <div
                key={i}
                className={f.single ? 'whitespace-nowrap' : 'break-words'}
                style={{ marginBottom: f.gap ? mm(1) : 0 }}
              >
                {f.text}
              </div>
            ))}
          </div>
        </div>
      ))}
    </Page>
  );
}

function IndexPage({ number, rows, first }) {
  return (
    <Page number={number}>
      {first && (
        <div className="absolute inset-x-0 text-center font-bold" style={{ top: mm(12), fontSize: '12pt', lineHeight: mm(4) }}>
          INDEX
        </div>
      )}
      {rows.map((r, k) => (
        <div
          key={k}
          className="absolute flex"
          style={{
            left: mm(r.x),
            top: mm(r.y),
            width: mm(60),
            height: mm(4),
            lineHeight: mm(4),
            fontSize: '8pt',
            borderTop: r.rule ? '0.1mm solid #000' : 'none',
          }}
        >
          <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">{r.name}</span>
          <span className="w-[10mm] shrink-0 text-right">{r.page}</span>
        </div>
      ))}
    </Page>
  );
}

function AllPages({ book, coverImages, contents, date, author, originalDate }) {
  const indexStart = FIRST_CATALOGUE_PAGE + book.catalogue.length;
  return (
    <>
      <Cover coverImages={coverImages} contents={contents} date={date} author={author} originalDate={originalDate} />
      <Copyright author={author} originalDate={originalDate} />
      <Preface />
      {book.catalogue.map((entries, k) => (
        <CataloguePage key={`c${k}`} number={FIRST_CATALOGUE_PAGE + k} entries={entries} />
      ))}
      {book.index.map((rows, k) => (
        <IndexPage key={`i${k}`} number={indexStart + k} rows={rows} first={k === 0} />
      ))}
    </>
  );
}

// Same pages, small, for the on-screen preview.
function Thumb({ label, children, scale }) {
  return (
    <figure className="min-w-0">
      <div
        className="overflow-hidden rounded border border-hair bg-white shadow-sm"
        style={{ width: `calc(${mm(PAGE_W)} * ${scale})`, height: `calc(${mm(PAGE_H)} * ${scale})` }}
      >
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
      <figcaption className="mt-1.5 text-[12px] text-steel">{label}</figcaption>
    </figure>
  );
}

// Month / Day / Year drop-downs, the same three boxes Dad's admin page used.
function DateDropdowns({ value, onChange, allowBlank }) {
  const [y, m, d] = value ? value.split('-').map(Number) : ['', '', ''];
  const thisYear = new Date().getFullYear();
  const years = [];
  for (let yr = thisYear + 1; yr >= 1990; yr -= 1) years.push(yr);
  const set = (part, v) => {
    const base = value ? { y, m, d } : (() => { const t = todayISO().split('-').map(Number); return { y: t[0], m: t[1], d: t[2] }; })();
    const next = { ...base, [part]: Number(v) };
    const maxDay = new Date(next.y, next.m, 0).getDate();
    if (next.d > maxDay) next.d = maxDay;
    onChange(`${next.y}-${String(next.m).padStart(2, '0')}-${String(next.d).padStart(2, '0')}`);
  };
  const sel = 'h-9 rounded-md border border-hair bg-white px-2 text-sm text-ink focus:border-oxblood focus:outline-none';
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <select className={sel} value={m || ''} onChange={(e) => set('m', e.target.value)}>
        {!value && <option value="">Month</option>}
        {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
      </select>
      <select className={sel} value={d || ''} onChange={(e) => set('d', e.target.value)}>
        {!value && <option value="">Day</option>}
        {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select className={sel} value={y || ''} onChange={(e) => set('y', e.target.value)}>
        {!value && <option value="">Year</option>}
        {years.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
      </select>
      {allowBlank && value && (
        <button type="button" onClick={() => onChange('')} className="text-[12px] font-medium text-oxblood hover:underline">
          {allowBlank}
        </button>
      )}
    </div>
  );
}

function TitlePageSettings({ settings, onSave, note }) {
  const [author, setAuthor] = useState(settings.author || '');
  useEffect(() => setAuthor(settings.author || ''), [settings.author]);
  return (
    <div className="rounded-[10px] border border-hair bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-bold text-ink">Title page</h2>
        {note && <span className="text-[12px] text-steel">{note}</span>}
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <label className="block text-[12px] font-medium text-steel">
          Author
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            onBlur={() => author !== settings.author && onSave({ author })}
            className="mt-1 h-9 w-full rounded-md border border-hair bg-white px-3 text-sm text-ink focus:border-oxblood focus:outline-none"
          />
        </label>
        <div className="block text-[12px] font-medium text-steel">
          Original date the book was made
          <DateDropdowns value={settings.original_date || ''} onChange={(v) => onSave({ original_date: v })} allowBlank="Clear" />
        </div>
        <div className="block text-[12px] font-medium text-steel">
          Date at the bottom of the title page {settings.print_date ? '' : '(today)'}
          <DateDropdowns value={settings.print_date || ''} onChange={(v) => onSave({ print_date: v })} allowBlank="Use today" />
        </div>
      </div>
    </div>
  );
}

const COVER_PICKS = [/farny/i, /wizard/i, /tarantella/i];

export default function ClassicBook({ items, contents, allPictures }) {
  const [book, setBook] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [printing, setPrinting] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setBook(null);
    setProgress({ done: 0, total: 0 });
    layoutClassicBook(items, {
      allPictures,
      onProgress: (done, total) => !cancelled && setProgress({ done, total }),
      isCancelled: () => cancelled,
    }).then((result) => !cancelled && setBook(result));
    return () => {
      cancelled = true;
    };
  }, [items, allPictures]);

  // Dad's cover used Farny, Wizard and Tarantella; fall back to the first pieces with photos.
  const coverImages = useMemo(() => {
    const withPics = items.filter((s) => s.images?.[0]);
    const picks = COVER_PICKS.map((re) => withPics.find((s) => re.test(s.name || ''))?.images[0]);
    const fallback = withPics.map((s) => s.images[0]).filter((u) => !picks.includes(u));
    return picks.map((u) => u || fallback.shift()).filter(Boolean);
  }, [items]);

  // Title-page dates, kept in BookSetting so they stay put between printings.
  const [settings, setSettings] = useState({ id: null, author: 'Thomas V. Willard', original_date: '', print_date: '' });
  const [savedNote, setSavedNote] = useState('');
  useEffect(() => {
    base44.entities.BookSetting.list('-created_date', 1)
      .then((rows) => rows?.[0] && setSettings((s) => ({ ...s, ...rows[0] })))
      .catch(() => {});
  }, []);
  const saveSettings = async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    const payload = { author: next.author || '', original_date: next.original_date || null, print_date: next.print_date || null };
    try {
      if (next.id) await base44.entities.BookSetting.update(next.id, payload);
      else {
        const created = await base44.entities.BookSetting.create(payload);
        setSettings((s) => ({ ...s, id: created.id }));
      }
      setSavedNote('Saved');
      setTimeout(() => setSavedNote(''), 1500);
    } catch {
      setSavedNote('Could not save');
    }
  };
  const date = settings.print_date || todayISO();
  const author = settings.author;
  const originalDate = settings.original_date;

  const print = async () => {
    setPrinting(true);
    const imgs = [...(printRef.current?.querySelectorAll('img') || [])];
    await Promise.all(
      imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })))
    );
    setPrinting(false);
    window.print();
  };

  const totalPages = book ? 3 + book.catalogue.length + book.index.length : 0;
  const indexStart = book ? FIRST_CATALOGUE_PAGE + book.catalogue.length : 0;
  const scale = 0.42;

  return (
    <div className="space-y-5">
      <style>{PRINT_CSS}</style>

      <TitlePageSettings settings={settings} onSave={saveSettings} note={savedNote} />

      <div className="flex flex-col gap-3 rounded-[10px] border border-hair bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-[14px] text-ink">
          {book ? (
            <>
              <span className="font-semibold">{totalPages} pages</span> · {book.pictures} pictures ·
              index starts on page {indexStart}
              {book.skipped > 0 && (
                <span className="text-steel"> · {book.skipped} entries without a photo left out</span>
              )}
            </>
          ) : (
            <>
              Measuring pictures… {progress.total ? `${progress.done} of ${progress.total}` : ''}
            </>
          )}
          <p className="mt-1 text-[12px] text-steel">
            In the print window choose Letter paper, Margins: None, Scale 100%, and Two-sided (flip on long edge).
          </p>
        </div>
        <button
          onClick={print}
          disabled={!book || printing}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-oxblood px-5 text-sm font-semibold text-white transition-colors hover:bg-oxblood-dark disabled:opacity-50"
        >
          <Printer className="h-4 w-4" /> {printing ? 'Loading pictures…' : 'Print the book'}
        </button>
      </div>

      {book && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          <Thumb label="Page 1 · Cover" scale={scale}>
            <Cover coverImages={coverImages} contents={contents} date={date} author={author} originalDate={originalDate} />
          </Thumb>
          <Thumb label="Page 2 · Copyright" scale={scale}>
            <Copyright author={author} originalDate={originalDate} />
          </Thumb>
          <Thumb label="Page 3 · Preface" scale={scale}>
            <Preface />
          </Thumb>
          {book.catalogue.slice(0, 4).map((entries, k) => (
            <Thumb key={k} label={`Page ${FIRST_CATALOGUE_PAGE + k}`} scale={scale}>
              <CataloguePage number={FIRST_CATALOGUE_PAGE + k} entries={entries} />
            </Thumb>
          ))}
          {book.index[0] && (
            <Thumb label={`Page ${indexStart} · Index`} scale={scale}>
              <IndexPage number={indexStart} rows={book.index[0]} first />
            </Thumb>
          )}
        </div>
      )}

      {book &&
        createPortal(
          <div className="classic-print" ref={printRef}>
            <AllPages book={book} coverImages={coverImages} contents={contents} date={date} author={author} originalDate={originalDate} />
          </div>,
          document.body
        )}
    </div>
  );
}

