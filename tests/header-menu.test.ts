/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// UX-023: the header's menu buttons say whether they are open, the desktop menu sits above the click-catcher
// overlay (so one click moves from one group to another), the columns are not cut at 400 px, and an open
// mobile menu locks the page behind it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync('src/components/Header.tsx', 'utf8');

test('the group buttons and the mobile menu button carry aria-expanded', () => {
  assert.match(source, /aria-expanded=\{activeDropdown === item\.label\}/);
  assert.match(source, /aria-expanded=\{mobileMenuOpen\}/);
});

test('the desktop menu is above the overlay, the columns are not cut, the open mobile menu locks scrolling', () => {
  assert.match(source, /hidden lg:flex items-center gap-1\.5 relative z-30/);
  assert.ok(source.includes('fixed inset-0 z-20'), 'the overlay stays at z-20');
  assert.ok(!source.includes('max-h-[400px]'), 'no column is cut at 400 px');
  assert.match(source, /if \(!mobileMenuOpen\) return undefined;\s+const previous = document\.body\.style\.overflow;\s+document\.body\.style\.overflow = 'hidden';/);
});
