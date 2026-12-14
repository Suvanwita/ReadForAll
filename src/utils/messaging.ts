import type { ActionResponse, ExtensionMessage } from '../types/messages';

function isInjectableUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('http://') || url.startsWith('https://');
}

/**
 * Returns the currently active tab in the current browser window.
 */
export async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
    return null;
  }
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] ?? null;
}

/**
 * Sends a typed message to a tab's content script.
 * If the tab was open prior to extension installation, injects content.js and retries once.
 */
export async function sendMessageToTab<TResponse = ActionResponse>(
  tabId: number,
  message: ExtensionMessage,
  tabUrl?: string,
): Promise<TResponse | null> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.sendMessage) {
    return null;
  }

  try {
    return (await chrome.tabs.sendMessage(tabId, message)) as TResponse;
  } catch {
    // Content script may not be loaded on already-open tabs; inject if supported.
    if (chrome.scripting?.executeScript && isInjectableUrl(tabUrl)) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['content.js'],
        });
        return (await chrome.tabs.sendMessage(tabId, message)) as TResponse;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Sends a typed message to the currently active tab.
 */
export async function sendMessageToActiveTab<TResponse = ActionResponse>(
  message: ExtensionMessage,
): Promise<TResponse | null> {
  const tab = await getActiveTab();
  if (!tab?.id) return null;
  return sendMessageToTab<TResponse>(tab.id, message, tab.url);
}
