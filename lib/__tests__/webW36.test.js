// Customer replies go once (review finding B2-M1): Send is off while Tera is drafting, and a reply on its way is shown as that.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../../components/AdminLeadReply.js', import.meta.url), 'utf8');

// The opening tag of the button that carries this onClick.
function buttonWith(onClick) {
  const at = source.indexOf(onClick);
  assert.notEqual(at, -1, `no button with ${onClick}`);
  return source.slice(source.lastIndexOf('<button', at), at);
}

test('both Send buttons are off while Tera is drafting', () => {
  assert.match(source, /const drafting = draft\?\.status === 'drafting';/);
  assert.match(buttonWith('setConfirming(true)'), /disabled=\{Boolean\(busy\) \|\| drafting \|\| !text\.trim\(\)\}/);
  assert.match(buttonWith("run('send'"), /disabled=\{Boolean\(busy\) \|\| drafting\}/);
});

test('a drafting message says how to write the reply yourself, and Discard stays on', () => {
  assert.match(source, /To write the reply yourself, discard the draft first\./);
  assert.doesNotMatch(buttonWith("run('discard'"), /drafting/);
});

test('a reply on its way shows its words and no Send button', () => {
  const start = source.indexOf("if (draft?.status === 'sending') {");
  assert.notEqual(start, -1, 'sending has its own view');
  const view = source.slice(start, source.indexOf('const drafting', start));
  assert.match(view, /This reply is being sent/);
  assert.match(view, /not\s+known whether the email went/);
  assert.match(view, /draft\.sent_text/);
  assert.doesNotMatch(view, /<button|<textarea/);
});
