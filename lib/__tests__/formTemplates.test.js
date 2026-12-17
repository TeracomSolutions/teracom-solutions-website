import test from 'node:test';
import assert from 'node:assert/strict';

import { ONLINE_FORMS, findOnlineForm } from '../onlineForms/index.js';
import { hasEdits } from '../onlineForms/edits.js';

// Tests for the /admin/forms/templates route and its per-form child routes.

test('every form listed on the templates page has a valid key', () => {
  for (const form of ONLINE_FORMS) {
    assert.ok(/^[a-z0-9-]+$/.test(form.key), `${form.key} is not a valid URL key`);
    const found = findOnlineForm(form.key);
    assert.ok(found, `findOnlineForm('${form.key}') returned null — the templates page would 404`);
  }
});

test('every form has the properties the templates table needs', () => {
  for (const form of ONLINE_FORMS) {
    assert.ok(form.title, `${form.key} missing title`);
    assert.ok(form.referencePrefix, `${form.key} missing referencePrefix`);
    assert.equal(typeof form.live, 'boolean', `${form.key} live must be boolean`);
  }
});

test('hasEdits returns false for null and empty edits', () => {
  assert.equal(hasEdits(null), false);
  assert.equal(hasEdits(undefined), false);
  assert.equal(hasEdits({}), false);
});

test('hasEdits returns true when edits contain changes', () => {
  assert.equal(hasEdits({ title: 'Changed' }), true);
  assert.equal(hasEdits({ sections: [{ id: 'a', heading: 'X' }] }), true);
});
