import { showElement, hideElement, announce, formatScore } from '../src/utils.js';

describe('utils', () => {
  test('showElement removes hidden class', () => {
    const el = document.createElement('div');
    el.classList.add('hidden');
    showElement(el);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  test('hideElement adds hidden class', () => {
    const el = document.createElement('div');
    hideElement(el);
    expect(el.classList.contains('hidden')).toBe(true);
  });

  test('showElement does nothing if element is null', () => {
    expect(() => showElement(null)).not.toThrow();
  });

  test('hideElement does nothing if element is null', () => {
    expect(() => hideElement(null)).not.toThrow();
  });
});

describe('announce', () => {
  let announcer;

  beforeEach(() => {
    announcer = document.createElement('div');
    announcer.id = 'sr-announcer';
    document.body.appendChild(announcer);
  });

  afterEach(() => {
    announcer.remove();
  });

  test('writes the message to the sr-announcer element', () => {
    jest.useFakeTimers();
    announce('Level complete!');
    jest.advanceTimersByTime(50);
    expect(announcer.textContent).toBe('Level complete!');
    jest.useRealTimers();
  });

  test('clears the region immediately so repeated messages still fire aria-live', () => {
    jest.useFakeTimers();
    announcer.textContent = 'Level complete!';
    announce('Level complete!');
    expect(announcer.textContent).toBe('');
    jest.advanceTimersByTime(50);
    expect(announcer.textContent).toBe('Level complete!');
    jest.useRealTimers();
  });

  test('does nothing when the announcer element is missing', () => {
    announcer.remove();
    expect(() => announce('Hello')).not.toThrow();
  });

  test('two announcements in a row are both read out, in order', () => {
    jest.useFakeTimers();
    const heard = [];
    const record = () => {
      if (heard.length === 0 || heard[heard.length - 1] !== announcer.textContent) {
        heard.push(announcer.textContent);
      }
    };

    announce('Save failed!');
    announce('Level complete!');

    jest.advanceTimersByTime(50); // first message lands
    record();
    jest.advanceTimersByTime(100); // region clears for the second message
    record();
    jest.advanceTimersByTime(50); // second message lands
    record();
    jest.advanceTimersByTime(100); // queue drains
    record();

    expect(heard.filter(Boolean)).toEqual(['Save failed!', 'Level complete!']);
    jest.useRealTimers();
  });

  test('returns true when the message was queued for announcement', () => {
    jest.useFakeTimers();
    expect(announce('Queued')).toBe(true);
    jest.runAllTimers();
    jest.useRealTimers();
  });

  test('returns false when there is no announcer', () => {
    announcer.remove();
    expect(announce('Lost')).toBe(false);
  });

  test('does nothing for an empty message', () => {
    announcer.textContent = 'previous';
    announce('');
    expect(announcer.textContent).toBe('previous');
  });

  test('formatScore adds thousands separators', () => {
    expect(formatScore(0)).toBe('0');
    expect(formatScore(1240)).toBe('1,240');
    expect(formatScore(113580)).toBe('113,580');
  });
});
