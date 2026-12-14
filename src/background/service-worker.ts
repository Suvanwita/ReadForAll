import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../settings/defaults';
import { loadSettings, saveSettings } from '../settings/settings';
import { sendMessageToActiveTab } from '../utils/messaging';

/**
 * Initializes default settings when the extension is first installed.
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    const existing = await chrome.storage.sync
      .get(SETTINGS_STORAGE_KEY)
      .catch(() => ({}));
    if (!existing || !(SETTINGS_STORAGE_KEY in existing)) {
      await saveSettings(DEFAULT_SETTINGS);
    }
  } else {
    // Ensure stored settings remain valid after updates.
    const current = await loadSettings();
    await saveSettings(current);
  }
});

/**
 * Routes global accessibility keyboard shortcuts to the active tab.
 */
chrome.commands?.onCommand.addListener(async (command) => {
  if (command === 'toggle-reader-mode') {
    await sendMessageToActiveTab({ type: 'TOGGLE_READER_MODE' });
  } else if (command === 'toggle-reading-ruler') {
    await sendMessageToActiveTab({ type: 'TOGGLE_RULER' });
  }
});
