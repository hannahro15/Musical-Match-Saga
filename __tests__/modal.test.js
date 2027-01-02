import { readFileSync } from 'fs';
import { openModal, closeModal } from '../src/modal.js';

function createModalFixture() {
  document.body.innerHTML = `
    <button id="opener">Open</button>
    <button id="fallback">Fallback</button>
    <div id="testModal" class="modal hidden" role="dialog" aria-modal="true">
      <div class="modal-content">
        <button id="firstBtn">First</button>
        <button id="secondBtn">Second</button>
      </div>
    </div>
  `;
  return {
    opener: document.getElementById('opener'),
    fallback: document.getElementById('fallback'),
    modal: document.getElementById('testModal'),
    firstBtn: document.getElementById('firstBtn'),
    secondBtn: document.getElementById('secondBtn')
  };
}

describe('shared modal helper (#105)', () => {
  test('opens a modal, moves focus to initialFocus (or first focusable), and restores focus on close', () => {
    const { opener, modal, firstBtn, secondBtn } = createModalFixture();
    opener.focus();

    openModal(modal);
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.activeElement).toBe(firstBtn);

    closeModal(modal);
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(document.activeElement).toBe(opener);

    openModal(modal, { initialFocus: secondBtn });
    expect(document.activeElement).toBe(secondBtn);

    closeModal(modal);
    expect(document.activeElement).toBe(opener);
  });

  test('closes on Escape and overlay clicks for dismissable modals and invokes onClose once', () => {
    const { opener, modal, firstBtn } = createModalFixture();
    const onClose = jest.fn();
    opener.focus();

    openModal(modal, { onClose });
    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener);

    openModal(modal, { onClose });
    // Clicking inside modal content must NOT dismiss it.
    firstBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Clicking the overlay itself closes it.
    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(opener);
  });

  test('ignores Escape and overlay clicks when dismissable is false', () => {
    const { modal } = createModalFixture();
    const onClose = jest.fn();

    openModal(modal, { dismissable: false, onClose });
    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(modal.classList.contains('hidden')).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    closeModal(modal);
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  test('supports explicit returnFocus and skips restoring focus when closing a hidden modal', () => {
    const { opener, fallback, modal } = createModalFixture();
    opener.focus();

    openModal(modal, { returnFocus: fallback });
    closeModal(modal);
    expect(document.activeElement).toBe(fallback);

    // Calling closeModal on an already-hidden modal must not steal focus.
    opener.focus();
    closeModal(modal, { returnFocus: fallback });
    expect(document.activeElement).toBe(opener);
  });

  test('cleans up listeners on close so repeated opens do not stack callbacks', () => {
    const { modal } = createModalFixture();
    const onClose = jest.fn();

    openModal(modal, { onClose });
    closeModal(modal); // closed externally, e.g. via showMenu()
    openModal(modal, { onClose });
    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('does not throw when the remembered opener is removed from the DOM', () => {
    const { opener, modal } = createModalFixture();
    opener.focus();
    openModal(modal);
    opener.remove();

    expect(() => closeModal(modal)).not.toThrow();
    expect(modal.classList.contains('hidden')).toBe(true);
  });
});

describe('only the dialog in front can be used (#106)', () => {
  let container, footer, tile, lower, upper, native;
  const byId = (id) => document.getElementById(id);
  const press = (key, target = document.body) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  beforeEach(() => {
    document.body.innerHTML = `
      <main class="container"><button id="tile">Tile</button></main>
      <div id="lower" class="modal hidden"><h2>Lower</h2><button id="lowerBtn">A</button><button id="lowerMain">B</button></div>
      <div id="upper" class="modal hidden"><h2>Upper</h2><button id="upperBtn">C</button></div>
      <dialog id="native"></dialog>
      <footer class="site-footer"><a href="#">Link</a></footer>
    `;
    container = document.querySelector('.container');
    footer = document.querySelector('.site-footer');
    [tile, lower, upper, native] = ['tile', 'lower', 'upper', 'native'].map(byId);
    tile.focus();
  });

  // A dialog left open keeps its listener on the document.
  afterEach(() => [lower, upper].forEach((modal) => closeModal(modal)));

  test('the page is inert while a dialog is open, and no longer when focus goes back to it', () => {
    const inertOnFocus = [];
    openModal(lower);
    expect([container.inert, footer.inert, lower.inert]).toEqual([true, true, false]);

    tile.addEventListener('focus', () => inertOnFocus.push(container.inert));
    closeModal(lower);
    expect([container.inert, footer.inert]).toEqual([false, false]);
    expect(inertOnFocus).toEqual([false]);
  });

  test('Escape closes a dismissable dialog after a click on its text moved focus out of it', () => {
    openModal(lower);
    document.activeElement.blur();
    press('Escape');

    expect(lower.classList.contains('hidden')).toBe(true);
    expect(document.activeElement).toBe(tile);
  });

  test('a dialog that opens over another takes its place until it closes', () => {
    openModal(lower);
    openModal(upper, { dismissable: false });
    expect([container.inert, lower.inert, upper.inert]).toEqual([true, true, false]);

    press('Escape');
    expect(lower.classList.contains('hidden')).toBe(false);

    closeModal(upper);
    expect([container.inert, lower.inert]).toEqual([true, false]);
    expect(document.activeElement).toBe(byId('lowerBtn'));

    press('Escape');
    expect(lower.classList.contains('hidden')).toBe(true);
    expect(container.inert).toBe(false);
  });

  test('a dialog that opens behind another gets focus when that one closes', () => {
    openModal(upper, { dismissable: false });
    openModal(lower, { initialFocus: byId('lowerMain'), dismissable: false });
    expect([lower.inert, upper.inert]).toEqual([true, false]);
    expect(document.activeElement).toBe(byId('upperBtn'));

    closeModal(upper);
    expect([container.inert, lower.inert]).toEqual([true, false]);
    expect(document.activeElement).toBe(byId('lowerMain'));
  });

  test('one press of Escape closes one dialog', () => {
    openModal(upper);
    openModal(lower);
    press('Escape');
    expect(upper.classList.contains('hidden')).toBe(true);
    expect(lower.classList.contains('hidden')).toBe(false);
  });

  test('the press of Escape that closes a dialog reaches no later listener of the page', () => {
    const later = jest.fn();
    openModal(lower);
    document.addEventListener('keydown', later);
    press('Escape');
    press('Escape');
    document.removeEventListener('keydown', later);
    expect(later).toHaveBeenCalledTimes(1);
  });

  test('an open dialog that was taken off the page does not take the Escape of the one on it', () => {
    openModal(upper);
    upper.remove();
    openModal(lower);
    press('Escape');
    expect(lower.classList.contains('hidden')).toBe(true);
  });

  test('Escape in a native dialog leaves the one behind it open', () => {
    openModal(lower);
    native.setAttribute('open', '');
    press('Escape', native);
    expect(lower.classList.contains('hidden')).toBe(false);
  });

  test('no dialog of the page is inside the part that becomes inert', () => {
    const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
    expect(page.querySelectorAll('.container, .site-footer')).toHaveLength(2);
    expect(page.querySelectorAll('.modal, dialog').length).toBeGreaterThan(0);
    expect(page.querySelectorAll('.container :is(.modal, dialog), .site-footer :is(.modal, dialog)')).toHaveLength(0);
  });
});
