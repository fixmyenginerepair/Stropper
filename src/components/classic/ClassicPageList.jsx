import { ArrowUpRight } from 'lucide-react';

// Tom's original pages, rebuilt from his PHP and served by this app under /classic-site/.
const SITE = '/classic-site/';
const CLASSIC_PAGES = [
  [/stropper_login/, '/admin'],
  [/stropper_contact/, `${SITE}stropper_contact_view.html`],
  [/stropper_help/, `${SITE}stropper_help.html`],
  [/stropper_view_links/, `${SITE}stropper_view_links.html`],
  [/stropper_collectors/, `${SITE}stropper_collectors.html`],
  [/stropper_view_details/, `${SITE}stropper_view_details.html?id=6aef86ee6014c6e139fbb706`],
  [/stropper_list/, `${SITE}stropper_list3.html`],
  [/stropper_index/, `${SITE}stropper_index_main.html?querytype=back`],
  [/^\/$/, `${SITE}stropper_index_main.html?querytype=back`],
];

export function classicHref(path) {
  const hit = CLASSIC_PAGES.find(([re]) => re.test(path || ''));
  return hit ? hit[1] : null;
}

export default function ClassicPageList({ pages }) {
  if (!pages.length) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pages.map((page) => {
        const href = classicHref(page.path);
        return (
          <article key={page.id} className="rounded-[10px] border border-hair bg-white p-5">
            <h3 className="font-heading text-lg font-bold text-ink">{page.title}</h3>
            {page.description && (
              <p className="mt-2 text-[13.5px] leading-relaxed text-steel">{page.description}</p>
            )}
            {page.path && (
              <p className="mt-3 break-all font-mono text-[11.5px] text-steel/70">{page.path}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px] font-semibold">
              {href ? (
                <a href={href} className="inline-flex items-center gap-1.5 text-oxblood hover:underline">
                  Open the original page <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-steel/70">Not part of the rebuilt site</span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
