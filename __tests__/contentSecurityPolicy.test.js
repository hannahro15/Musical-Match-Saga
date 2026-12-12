import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');
const pages = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();

test.each(pages)('%s declares a Content Security Policy in its head', (page) => {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const policy = doc.head.querySelector('meta[http-equiv="Content-Security-Policy" i][content]');

  expect(policy?.getAttribute('content').trim()).toBeTruthy();
});
