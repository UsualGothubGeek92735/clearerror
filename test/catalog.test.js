'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { catalog } = require('../src/catalog');

function groupCount(regex) {
  // Matching the empty string against `<regex>|` returns one slot per
  // capturing group, all undefined. That counts groups without parsing regex.
  return new RegExp(`${regex.source}|`).exec('').length - 1;
}

function referencedGroups(template) {
  const found = new Set();
  for (const match of String(template).matchAll(/\{(\d+)\}/g)) found.add(Number(match[1]));
  return found;
}

test('catalog has entries', () => {
  assert.ok(catalog.length >= 50, `expected a substantial catalog, got ${catalog.length}`);
});

test('catalog ids are unique', () => {
  const ids = catalog.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every entry is complete and well-formed', () => {
  for (const entry of catalog) {
    assert.ok(entry.id && typeof entry.id === 'string', 'id');
    assert.ok(entry.match instanceof RegExp, `${entry.id}: match must be a RegExp`);
    assert.ok(!entry.match.flags.includes('g'), `${entry.id}: global regexes keep lastIndex state`);
    for (const field of ['title', 'plain', 'why', 'fix']) {
      assert.ok(typeof entry[field] === 'string' && entry[field].trim().length > 0, `${entry.id}: ${field}`);
    }
  }
});

test('templates never reference a capture group the regex does not have', () => {
  for (const entry of catalog) {
    const count = groupCount(entry.match);
    for (const field of ['title', 'plain', 'why', 'fix']) {
      for (const group of referencedGroups(entry[field])) {
        assert.ok(group <= count, `${entry.id}: ${field} references {${group}} but the regex has ${count} group(s)`);
      }
    }
  }
});
