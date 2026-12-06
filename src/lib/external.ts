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
