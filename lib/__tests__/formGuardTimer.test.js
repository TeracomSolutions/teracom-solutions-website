// The browser's half of the spam guard measures how long a form was open without the computer's clock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';

import { fakeBrowser, render, until } from './helpers/renderComponent.mjs';
import { ELAPSED_FIELD, MIN_FILL_MS, checkSubmission } from '../formGuard.js';

/** Runs `work` on a computer whose clock is wrong, with `opened` ms going by between open and send. */
async function onWrongClock(work) {
  const realNow = Date.now;
  const realPerformance = performance.now;
  let passed = 0;
  Date.now = () => realNow() + 90_000;
  performance.now = () => 5_000 + passed;
  try {
    return await work((ms) => { passed += ms; });
  } finally {
    Date.now = realNow;
    performance.now = realPerformance;
  }
}

test('the contact form sends the time it was open', async () => {
  await onWrongClock(async (wait) => {
    fakeBrowser({ fetch: async () => new Response('{}') });
    const { default: FormGuard } = await import('@/components/FormGuard');
    const view = await render(h('form', null, h(FormGuard)));
    await until(() => view.container.all((n) => n.nodeName === 'FORM')[0]?.listeners?.length, 500);
    const form = view.container.all((n) => n.nodeName === 'FORM')[0];
    wait(60_000);
    form.dispatch('submit');
    const field = form.all((n) => n.attributes.name === ELAPSED_FIELD || n.name === ELAPSED_FIELD)[0];
    assert.ok(field, 'the form has the field');
    assert.equal(Number(field.value), 60_000);
    view.unmount();
  });
});

test('the other forms send the time they were open', async () => {
  await onWrongClock(async (wait) => {
    fakeBrowser({ fetch: async () => new Response('{}') });
    const { useFormGuard } = await import('@/components/FormGuard');
    let guard;
    function Form() {
      guard = useFormGuard();
      return h('form', null, guard.fields);
    }
    const view = await render(h(Form));
    await until(() => guard && guard.values().form_started, 500);
    wait(60_000);
    assert.equal(guard.values()[ELAPSED_FIELD], 60_000);
    view.unmount();
  });
});

test('the measured time is used before the two clocks are compared', () => {
  const now = 1_800_000_000_000;
  const check = (over) => checkSubmission({ trap: '', now, ...over }).reasons;
  assert.deepEqual(check({ started: now + 120_000, elapsed: '60000' }), []);
  assert.deepEqual(check({ started: now + 30_000, elapsed: MIN_FILL_MS }), []);
  assert.deepEqual(check({ started: now - 60_000, elapsed: 1000 }), ['too-fast'], 'a quick send is still caught');
  assert.deepEqual(check({ started: now - 60_000, elapsed: -5 }), ['too-fast']);
  assert.deepEqual(check({ started: now - 60_000, elapsed: '' }), [], 'a page opened before this change still works');
  assert.deepEqual(check({ elapsed: 'abc' }), ['no-timer']);
  assert.deepEqual(check({ trap: 'x', started: now, elapsed: 60_000 }), ['trap']);
});
