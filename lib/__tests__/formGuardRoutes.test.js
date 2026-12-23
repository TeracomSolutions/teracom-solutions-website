// A real enquiry is never lost quietly over its timer: the real form routes, with a stand-in backend.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import './helpers/renderComponent.mjs';

import { ELAPSED_FIELD, MIN_FILL_MS, STARTED_FIELD, TRAP_FIELD } from '../formGuard.js';

const SIGNATURE = 'data:image/png;base64,AAAA';
let delivered = [];

beforeEach(() => {
  delivered = [];
  delete process.env.TURNSTILE_SECRET_KEY;
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === 'POST') delivered.push(String(url));
    return new Response(JSON.stringify({ reference: 'F-1' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
});

let visitor = 0;
const headers = () => ({ 'x-forwarded-for': `10.0.0.${(visitor += 1)}` });
const jsonRequest = (path, body) => new Request(`http://localhost${path}`, {
  method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

function answerFor(field) {
  if (field.type === 'email') return 'jane@customer.example';
  if (field.options) {
    const option = field.options[0];
    const value = typeof option === 'string' ? option : option.value;
    return field.type === 'checkboxes' ? [value] : value;
  }
  if (field.type === 'checkbox') return true;
  if (field.validate) return '51 824 753 556';
  return '1';
}

async function serviceRequest(guard) {
  const { findRequestForm, valueFields } = await import('@/lib/requestForms');
  const { POST } = await import('@/app/api/requests/route');
  const form = findRequestForm('service-request');
  const values = Object.fromEntries([...valueFields(form).map((f) => [f.id, answerFor(f)]), ...form.declarations.map((d) => [d.id, true])]);
  return POST(jsonRequest('/api/requests', { form: form.slug, values, guard }));
}

async function accountApplication(guard) {
  const { missingFrom, visibleDeclarations, visibleFields, visibleSteps } = await import('@/lib/accountApplication');
  const { POST } = await import('@/app/api/account-application/route');
  const values = { signature: SIGNATURE };
  const directors = [];
  // Answers open further steps, so go round until nothing is missing.
  for (let round = 0; round < 6; round += 1) {
    for (const step of visibleSteps(values)) {
      for (const field of visibleFields(step, values)) if (field.type !== 'heading') values[field.id] ??= answerFor(field);
      for (const d of visibleDeclarations(step, values)) values[d.id] = true;
      if (step.repeatable && !directors.length) directors.push(Object.fromEntries(step.repeatable.fields.map((f) => [f.id, answerFor(f)])));
    }
  }
  assert.deepEqual(visibleSteps(values).flatMap((step) => missingFrom(step, values, step.repeatable ? directors : [])), []);
  return POST(jsonRequest('/api/account-application', { values, directors, guard }));
}

async function signedForm(guard) {
  const { findOnlineForm } = await import('@/lib/onlineForms');
  const { POST } = await import('@/app/api/forms/[key]/route');
  const form = findOnlineForm('return-request');
  const values = { agree: true, signedName: 'Jane', signature: SIGNATURE };
  for (const section of form.sections) {
    for (const field of section.fields) {
      if (field.required && field.type !== 'file') {
        values[field.id] = field.type === 'repeater' ? [Object.fromEntries(field.fields.map((f) => [f.id, answerFor(f)]))] : answerFor(field);
      }
    }
  }
  return POST(jsonRequest('/api/forms/return-request', { values, files: [], guard }), { params: Promise.resolve({ key: form.key }) });
}

async function contactForm(guard) {
  const { POST } = await import('@/app/api/leads/route');
  const { NextRequest } = await import('next/server');
  const form = new FormData();
  for (const [k, v] of Object.entries({ name: 'Jane', email: 'jane@customer.example', interest: 'Talk to Sales', message: 'Twelve cameras please', ...guard })) form.set(k, String(v));
  // The advertising copy of the lead is sent after the answer, which needs a running Next.js.
  return POST(new NextRequest('http://localhost/api/leads', { method: 'POST', headers: headers(), body: form }));
}

const JSON_FORMS = { 'service request': serviceRequest, 'account application': accountApplication, 'signed form': signedForm };
const TIMING = {
  'no timer at all': () => ({ [TRAP_FIELD]: '' }),
  'a clock two minutes ahead': () => ({ [TRAP_FIELD]: '', [STARTED_FIELD]: Date.now() + 120_000 }),
  'sent in under three seconds': () => ({ [TRAP_FIELD]: '', [STARTED_FIELD]: Date.now() }),
};

for (const [name, send] of Object.entries(JSON_FORMS)) {
  for (const [why, guard] of Object.entries(TIMING)) {
    test(`${name}: ${why} is refused openly, not thrown away`, async () => {
      const response = await send(guard());
      const body = await response.json();
      assert.equal(response.status, 400);
      assert.match(body.error, /not sent.*sales@teracomsolutions\.com\.au/);
      assert.equal('ok' in body, false);
      assert.deepEqual(delivered, [], 'and it is still not delivered');
    });
  }

  test(`${name}: a wrong clock does not matter when the page measured the time itself`, async () => {
    const response = await send({ [TRAP_FIELD]: '', [STARTED_FIELD]: Date.now() + 120_000, [ELAPSED_FIELD]: 60_000 });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
    assert.equal(delivered.length, 1);
  });

  test(`${name}: a caught bot still gets the ordinary answer and nothing is delivered`, async () => {
    const response = await send({ [TRAP_FIELD]: 'http://spam.example' });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
    assert.deepEqual(delivered, []);
  });
}

const landsOn = (response) => new URL(response.headers.get('location')).searchParams.get('lead');

for (const [why, guard] of Object.entries(TIMING)) {
  test(`contact form: ${why} is refused openly, not thrown away`, async () => {
    assert.equal(landsOn(await contactForm(guard())), 'error');
    assert.deepEqual(delivered, []);
  });
}

test('contact form: a wrong clock does not matter when the page measured the time itself', async () => {
  // Past the guard: the enquiry reaches the backend. What follows needs a running Next.js.
  await contactForm({ [TRAP_FIELD]: '', [STARTED_FIELD]: Date.now() + 120_000, [ELAPSED_FIELD]: MIN_FILL_MS }).catch(() => null);
  assert.equal(delivered.length, 1);
  assert.match(delivered[0], /\/leads\/$/);
});

test('contact form: a caught bot still gets the ordinary answer and nothing is delivered', async () => {
  assert.equal(landsOn(await contactForm({ [TRAP_FIELD]: 'x' })), 'received');
  assert.equal(landsOn(await contactForm({ [TRAP_FIELD]: '', message: '[url=http://a.example]x[/url]' })), 'received', 'spam text is not told about its timer');
  assert.deepEqual(delivered, []);
});
