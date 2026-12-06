import { readFileSync } from 'node:fs';
import { URL } from 'node:url';

const reportDirectory = new URL('../coverage/restaurant/', import.meta.url);
const html = readFileSync(new URL('index.html', reportDirectory), 'utf8');
const lcov = readFileSync(new URL('lcov.info', reportDirectory), 'utf8');

if (!html.trim() || !/^LF:[1-9]\d*\r?$/m.test(lcov)) {
  throw new Error('Vitest coverage must contain an HTML report and measured production lines.');
}
