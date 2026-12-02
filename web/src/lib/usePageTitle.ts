import { useEffect } from 'react';

export const SITE_TITLE = 'Publisense';
export const HOME_TITLE = 'Publisense: public feedback boards for the software you use';

/** "Title · Publisense", or the site name alone for a null title. */
export function pageTitle(title: string | null | undefined): string {
  return title ? `${title} · ${SITE_TITLE}` : SITE_TITLE;
}

/**
 * Sets the tab title (document.title) for the page. Board, hub and post pages
 * pass the board or hub name or the post title once it loads (null while it
 * loads keeps the site name). Pass `{ full: true }` for a complete title that
 * already includes the site name (such as HOME_TITLE). The title goes back to
 * the site name when the page unmounts, so a page that sets none never keeps
 * the last one's.
 */
export function usePageTitle(title: string | null | undefined, options?: { full?: boolean }) {
  const full = options?.full ?? false;
  useEffect(() => {
    document.title = full && title ? title : pageTitle(title);
  }, [title, full]);
  useEffect(
    () => () => {
      document.title = SITE_TITLE;
    },
    [],
  );
}
