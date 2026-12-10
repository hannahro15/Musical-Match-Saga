// utils.js - General utility functions

/**
 * Formats a score with thousands separators, using a fixed locale so it looks
 * the same for every player.
 * @param {number} n
 * @returns {string}
 */
export function formatScore(n) {
  return n.toLocaleString('en-GB');
}

export function showElement(element) {
  if (element) {
    element.classList.remove('hidden');
  }
}


export function hideElement(element) {
  if (element) {
    element.classList.add('hidden');
  }
}

// Announcement queue: one message is read out at a time, so two
// announcements made back to back (e.g. a failed save followed by the level
// result) are both heard, in order, instead of the second overwriting the
// first. Each message still clears the region first so repeated identical
// messages are still announced (aria-live only fires on content change).
// The queue lives on the announcer element (via a WeakMap) so each live
// region has its own state.
const announcerStates = new WeakMap();

function stateFor(announcer) {
  let state = announcerStates.get(announcer);
  if (!state) {
    state = { queue: [], busy: false };
    announcerStates.set(announcer, state);
  }
  return state;
}

/**
 * Announces a message to screen-reader users via the hidden #sr-announcer
 * live region.
 * @param {string} message
 * @returns {boolean} true when the message was queued for announcement.
 */
export function announce(message) {
  const announcer = document.getElementById('sr-announcer');
  if (!announcer || !message) return false;
  const state = stateFor(announcer);
  state.queue.push(message);
  if (!state.busy) readNextAnnouncement(announcer);
  return true;
}

function readNextAnnouncement(announcer) {
  const state = stateFor(announcer);
  const message = state.queue.shift();
  if (message === undefined) {
    state.busy = false;
    return;
  }
  state.busy = true;
  announcer.textContent = '';
  // Force a reflow/microtask so identical consecutive messages re-announce.
  window.setTimeout(() => {
    announcer.textContent = message;
    // Give the live region a moment to register the change before the next
    // message is read out.
    window.setTimeout(() => readNextAnnouncement(announcer), 100);
  }, 50);
}
