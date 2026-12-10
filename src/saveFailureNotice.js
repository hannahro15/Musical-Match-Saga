// saveFailureNotice.js - The "Couldn't save your progress" notice, shared by
// gameController.js (saves during play, #195) and levelOutcomes.js (saves at
// level end, #322). It lives here so both can import it: levelOutcomes is
// imported by gameController, so defining it in gameController would add a
// circular import (see #118).
import { showElement, hideElement, announce } from './utils.js';
import { loadGameProgress, clearGameProgress } from './storage.js';
import * as dom from './domElements.js';

let saveFailureShown = false;
let saveFailureTimeout = null;

export function showNotice(message) {
  const announced = announce(message);
  // domElements reads the element once at import time, which is null in
  // tests that build the DOM later; fall back to a live lookup then.
  const notice = dom.saveFailedNotice || document.getElementById('saveFailedNotice');
  if (notice) {
    notice.textContent = message;
    showElement(notice);
    clearTimeout(saveFailureTimeout);
    saveFailureTimeout = setTimeout(() => hideElement(notice), 5000);
  }
  return announced;
}

export function reportSaveFailureOnce() {
  if (saveFailureShown) return;
  // Only mark the failure as reported once it has actually been queued for
  // announcement, so a missing live region doesn't use up the once-only
  // flag silently.
  if (!showNotice("Couldn't save your progress. Your browser may be blocking storage.")) return;
  saveFailureShown = true;
}

// clearGameProgress returns false both when there was nothing to clear and
// when the write failed; only the second is a failed save. Returns false only
// when a save was there and could not be cleared.
export function clearProgressOrReport() {
  if (loadGameProgress() === null) return true;
  if (clearGameProgress()) return true;
  reportSaveFailureOnce();
  return false;
}

// Lets tests show the notice again after a previous test already showed it.
export function resetSaveFailureNotice() {
  saveFailureShown = false;
  clearTimeout(saveFailureTimeout);
  saveFailureTimeout = null;
}
