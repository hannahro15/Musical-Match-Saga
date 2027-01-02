// modal.js - Shared helper for opening and closing .modal dialogs with
// consistent focus management, an inert page behind them, Esc handling,
// overlay-click dismissal, and automatic listener cleanup.

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PAGE_SELECTOR = '.container, .site-footer';

const modalState = new WeakMap();

function getFirstFocusable(modal) {
  return modal?.querySelector(FOCUSABLE_SELECTOR) || null;
}

function isModalOpen(modal) {
  return Boolean(modal) && !modal.classList.contains('hidden');
}

// All dialogs share one z-index, so of several open ones the last in the page is in front.
function getFrontModal() {
  return Array.from(document.querySelectorAll('.modal:not(.hidden)')).pop() || null;
}

// Only the dialog in front can be used: the page and any dialog behind it are inert.
function updateInert() {
  const front = getFrontModal();
  document.querySelectorAll(PAGE_SELECTOR).forEach((element) => {
    element.inert = Boolean(front);
  });
  document.querySelectorAll('.modal').forEach((modal) => {
    modal.inert = Boolean(front) && modal !== front;
  });
}

function focusInside(modal) {
  (modalState.get(modal)?.initialFocus || getFirstFocusable(modal))?.focus();
}

function restoreFocusTo(target) {
  if (target && target.isConnected && typeof target.focus === 'function') {
    target.focus();
  }
}

function detachListeners(modal) {
  const state = modalState.get(modal);
  if (!state) { return; }
  if (state.keydownHandler) {
    document.removeEventListener('keydown', state.keydownHandler);
  }
  if (state.clickHandler) {
    modal.removeEventListener('click', state.clickHandler);
  }
  state.keydownHandler = null;
  state.clickHandler = null;
}

/**
 * Opens a modal dialog, remembers the opener for focus return, moves focus
 * immediately into the dialog, and wires optional Esc / overlay dismissal.
 * @param {HTMLElement|null} modal
 * @param {Object} [options]
 * @param {HTMLElement|null} [options.initialFocus] - Element to focus on open (defaults to first focusable).
 * @param {HTMLElement|null} [options.returnFocus] - Explicit element to focus on close instead of activeElement.
 * @param {boolean} [options.dismissable=true] - Whether Esc and overlay clicks close the modal.
 * @param {Function} [options.onClose] - Callback run when dismissed via Esc or overlay click (or runOnClose: true).
 */
export function openModal(modal, {
  initialFocus = null,
  returnFocus = null,
  dismissable = true,
  onClose = null
} = {}) {
  if (!modal) { return; }

  // If reopening an already-open modal, clear old listeners without losing the original opener.
  const existing = modalState.get(modal);
  const opener = existing && isModalOpen(modal)
    ? existing.opener
    : (returnFocus || (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  detachListeners(modal);
  modal.classList.remove('hidden');
  updateInert();

  const state = {
    opener,
    initialFocus: typeof initialFocus?.focus === 'function' ? initialFocus : null,
    dismissable,
    onClose,
    keydownHandler: null,
    clickHandler: null
  };

  if (dismissable) {
    state.keydownHandler = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) { return; }
      // The key is for the dialog in front of this one, or for a native <dialog>; one taken off the page gets none.
      if (modal.inert || !modal.isConnected || document.querySelector('dialog[open]')) { return; }
      event.preventDefault();
      // Closing this dialog frees the one behind it, whose listener must not see the same key.
      event.stopImmediatePropagation();
      closeModal(modal, { runOnClose: true });
    };
    state.clickHandler = (event) => {
      if (event.target === modal) {
        closeModal(modal, { runOnClose: true });
      }
    };
    // On the document, because a click on the dialog's text moves focus out of it.
    document.addEventListener('keydown', state.keydownHandler);
    modal.addEventListener('click', state.clickHandler);
  }

  modalState.set(modal, state);

  // One that opens behind another gets focus when that one closes.
  if (!modal.inert) { focusInside(modal); }
}

/**
 * Closes a modal dialog, cleans up its listeners, and restores focus.
 * @param {HTMLElement|null} modal
 * @param {Object} [options]
 * @param {boolean} [options.restoreFocus=true] - Set false when the caller moves focus itself.
 * @param {HTMLElement|null} [options.returnFocus] - Override the remembered opener element.
 * @param {boolean} [options.runOnClose=false] - Invoke the modal's onClose callback if present.
 */
export function closeModal(modal, {
  restoreFocus = true,
  returnFocus = null,
  runOnClose = false
} = {}) {
  if (!modal) { return; }

  const state = modalState.get(modal);
  const wasOpen = isModalOpen(modal);
  detachListeners(modal);
  modalState.delete(modal);
  modal.classList.add('hidden');
  updateInert();

  if (runOnClose && wasOpen && typeof state?.onClose === 'function') {
    state.onClose();
  }

  if (restoreFocus && wasOpen) {
    restoreFocusTo(returnFocus || state?.opener);
  }

  const front = getFrontModal();
  if (wasOpen && front && !front.contains(document.activeElement)) { focusInside(front); }
}
