import type { MouseEvent } from 'react';

/**
 * Opens an external link in a new tab. When popups are blocked — inside an
 * embedded preview, for example — it navigates this tab instead, so the link
 * never silently does nothing.
 */
export function openExternal(url: string) {
  // 'noopener' makes window.open always return null, so open first and then
  // cut the opener link; only fall back when the popup was truly blocked.
  const opened = window.open(url, '_blank');
  if (opened) opened.opener = null;
  else window.location.href = url;
}

/**
 * Click handler for an `<a href target="_blank">`. Modifier clicks are left to
 * the browser; a plain click is handled here so the link opens even when a new
 * tab cannot be opened.
 */
export function openExternalClick(url: string) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openExternal(url);
  };
}
