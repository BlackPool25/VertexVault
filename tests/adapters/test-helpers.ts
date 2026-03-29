import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads an HTML fixture from tests/adapters/fixtures into the current jsdom document.
 */
export function loadFixture(relativePath: string): void {
  const fixturePath = path.resolve(process.cwd(), 'tests/adapters/fixtures', relativePath);
  const html = fs.readFileSync(fixturePath, 'utf8');
  document.body.innerHTML = html;
}
