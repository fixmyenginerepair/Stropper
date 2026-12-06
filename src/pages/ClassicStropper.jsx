import { useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import ClassicPageList from '@/components/classic/ClassicPageList';
import ArchiveRegister from '@/components/classic/ArchiveRegister';
import ArchiveItemForm from '@/components/classic/ArchiveItemForm';
import { Image } from '@/components/ui/image';

const BANNER_IMAGE =
  'https://media.base44.com/images/public/6aef7ea3490a3928d32a4982/11338a08c384001279a59e513deaab61_generated_image.png';

export default function ClassicStropper() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editing, setEditing] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState('');

  const load = () =>
    base44.entities.ArchiveItem.list({ sort: 'position', limit: 200 }).then((page) => {
      setItems(page.items || []);
      setLoading(false);
    });

  useEffect(() => {
    load();
    base44.auth
      .me()
      .then((user) => setIsAdmin(user?.role === 'admin'))
      .catch(() => setIsAdmin(false));
  }, []);

  // Admins only: the server checks the account and hands back a 5-minute download link.
  const download = async (item) => {
    setDownloadError('');
    setDownloading(item.id);
    // Open the tab now, while the click still counts, so pop-up blockers allow it.
    const tab = window.open('', '_blank');
    try {
      const res = await base44.functions.invoke('archiveDownload', { id: item.id });
      const url = res?.data?.url;
      if (!url) throw new Error(res?.data?.error || 'Download failed');
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (e) {
      if (tab) tab.close();
      setDownloadError(e?.response?.data?.error || e?.data?.error || e.message || 'Download failed');
    } finally {
      setDownloading(null);
    }
  };

  const pages = items.filter((item) => item.kind === 'page');
  const files = items.filter((item) => item.kind !== 'page');
  const archivedCount = files.filter((item) => item.file_uri || item.bytes || item.checksum).length;
  const formItem = editing && editing !== 'new' ? editing : null;

  return (
    <div>
      <section className="bg-navy text-white">
        <div className="archive-container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
          <div>
            <p className="eyebrow text-white/55">Part of the record</p>
            <h1 className="mt-3 font-heading text-[1.9rem] font-bold leading-tight sm:mt-4 sm:text-[3rem]">
              Classic Stropper
            </h1>
            <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70">
              The site as Tom Willard built it: hand-written PHP over a MySQL database and thirty years
              of collecting. His pages are rebuilt here from his own code — the same layout, colours,
              search and lists — reading the live collection.
            </p>
            <a
              href="/classic-site/stropper_index_main.html?querytype=back"
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-oxblood px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-oxblood-dark"
            >
              Open the original Stropper.com
            </a>
            <dl className="mt-9 flex flex-wrap gap-x-12 gap-y-5 border-t border-white/15 pt-7">
              <div>
                <dt className="eyebrow text-white/45">Items in the classic database</dt>
                <dd className="mt-1 font-heading text-2xl font-bold">1,906</dd>
              </div>
              <div>
                <dt className="eyebrow text-white/45">Built with</dt>
                <dd className="mt-1 font-heading text-2xl font-bold">PHP · MySQL</dd>
              </div>
              <div>
                <dt className="eyebrow text-white/45">Preserved</dt>
                <dd className="mt-1 font-heading text-2xl font-bold">Read-only</dd>
              </div>
            </dl>
          </div>

          <div
            data-no-zoom
            className="relative h-[240px] overflow-hidden rounded-[12px] sm:h-[320px] lg:h-[400px]"
          >
            <Image
              src={BANNER_IMAGE}
              alt="A leather strop hanging from a brass hook beside a straight razor and shaving mug"
              className="h-full w-full object-cover"
              fittingType="fill"
            />
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20" />
          </div>
        </div>
      </section>

      <section className="archive-container py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow text-oxblood">The classic pages</p>
          <h2 className="mt-3 font-heading text-2xl font-bold text-ink">
            Every page, as he made it
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-steel">
            Each page of the original site, rebuilt from his PHP and running here on Stropper.com.
          </p>
        </div>
        <div className="mt-7">
          {loading ? (
            <p className="rounded-[10px] border border-hair bg-white p-10 text-center text-sm text-steel">
              Opening the archive…
            </p>
          ) : (
            <ClassicPageList pages={pages} />
          )}
        </div>
      </section>

      <section className="border-y border-hair bg-white/60">
        <div className="archive-container py-10 sm:py-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-oxblood">The master copies</p>
              <h2 className="mt-3 font-heading text-2xl font-bold text-ink">
                The original code and the database
              </h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-steel">
                The PHP, HTML, CSS, JavaScript and Java that ran the old site, and the SQL dump that
                holds the data as it was entered by hand. Each file is added once, stored exactly as
                recovered, and never edited.
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setEditing('new')}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-oxblood px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-oxblood-dark"
              >
                <Plus className="h-4 w-4" /> Add a file
              </button>
            )}
          </div>

          <p className="mt-6 text-[13px] text-steel/80">
            {archivedCount} of {files.length} master copies verified and stored.
          </p>
          {!isAdmin && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-hair bg-white px-4 py-2.5 text-[13px] text-steel">
              <Lock className="h-3.5 w-3.5 text-oxblood" />
              Downloads are for the site admins.{' '}
              <Link to={`/login?returnTo=${encodeURIComponent('/classic')}`} className="font-semibold text-oxblood hover:underline">
                Admin sign in
              </Link>
            </p>
          )}
          {downloadError && (
            <p className="mt-3 text-[13px] font-semibold text-oxblood">{downloadError}</p>
          )}

          <div className="mt-5">
            {loading ? (
              <p className="rounded-[10px] border border-hair bg-white p-10 text-center text-sm text-steel">
                Reading the register…
              </p>
            ) : (
              <ArchiveRegister
                items={files}
                isAdmin={isAdmin}
                onAttach={setEditing}
                onDownload={download}
                downloading={downloading}
              />
            )}
          </div>
        </div>
      </section>

      <section className="archive-container py-10 sm:py-14">
        <div className="rounded-[10px] border border-hair bg-white p-7">
          <h2 className="font-heading text-xl font-bold text-ink">When the domain moves</h2>
          <ul className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-steel">
            <li>
              <span className="font-semibold text-ink">The original site lives here now.</span> Tom's
              pages run inside Stropper.com itself, so nothing depends on the old server or an
              outside service.
            </li>
            <li>
              <span className="font-semibold text-ink">The master copies are verifiable.</span> Each
              archived file carries its original path, size and a SHA-256 checksum, so any copy can
              be checked against what was stored.
            </li>
          </ul>
        </div>
      </section>

      {editing && (
        <ArchiveItemForm
          key={formItem?.id || 'new'}
          open
          item={formItem}
          onClose={() => setEditing(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}