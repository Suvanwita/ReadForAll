/**
 * Checks whether an element is an editable field or interactive control
 * where global reading shortcuts or style overrides must not interfere.
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const tagName = target.tagName.toLowerCase();
  if (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    tagName === 'option'
  ) {
    return true;
  }
  if ((target as HTMLElement).isContentEditable) return true;
  return target.closest('[contenteditable="true"], [role="textbox"]') !== null;
}

/**
 * Returns trimmed currently selected text on the page, or empty string if none.
 */
export function getSelectedPageText(): string {
  const selection = window.getSelection();
  return selection ? selection.toString().trim() : '';
}

/**
 * Safely resolves an extension asset URL when running inside a browser extension,
 * falling back to a root-relative path in standalone preview/test environments.
 */
export function getExtensionResourceUrl(path: string): string {
  const normalized = path.replace(/^\/+/, '');
  if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    try {
      return chrome.runtime.getURL(normalized);
    } catch {
      return `/${normalized}`;
    }
  }
  return `/${normalized}`;
}
