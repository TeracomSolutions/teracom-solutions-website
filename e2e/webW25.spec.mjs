import { expect, test } from '@playwright/test';

// The sign-up question in a real browser (job W25): presses go through the browser's own check of the form, which
// stops a form with an empty required box before the page hears of it. Both addresses are answered here.
async function open(page, load) { // load(n): 'down', a promise to wait for, or nothing
  const seen = { asked: 0, sent: [], reply: [200, {}] };
  await page.clock.install();
  await page.route('**/api/customer/captcha', async (route) => {
    const n = ++seen.asked;
    const how = load(n);
    if (how === 'down') return route.abort();
    await how;
    return route.fulfill({ json: { question: `${n} + 1`, token: `t${n}` } });
  });
  await page.route('**/api/customer/signup', (route) => {
    const sent = route.request().postDataJSON();
    seen.sent.push([sent.captcha_token, sent.captcha_answer]);
    return seen.reply === 'down' ? route.abort() : route.fulfill({ status: seen.reply[0], json: seen.reply[1] });
  });
  await page.goto('/account/signup');
  const form = page.locator('form.auth-form');
  seen.box = form.locator('label', { hasText: /What is|[Vv]erification question/ }).locator('xpath=following-sibling::input');
  seen.says = form.getByRole('alert');
  seen.question = (n) => expect(form.getByText(`What is ${n} + 1?`)).toBeVisible();
  seen.press = () => form.locator('button[type=submit]').click();
  for (const field of await form.locator('input[required]:not([type=radio])').all()) {
    const id = await field.getAttribute('id');
    if (id) await field.fill(id === 'email' ? 'a@example.test' : /postcode/i.test(id) ? '2000' : /phone/i.test(id) ? '0400000000' : 'password123');
  }
  for (const list of await form.locator('select[required]').all()) await list.selectOption({ index: 1 });
  return seen;
}

test('a press with no question and an empty box loads a new question', async ({ page }) => {
  let down = true;
  const seen = await open(page, () => (down ? 'down' : null));
  await expect(seen.says).toContainText('Unable to load');
  down = false;
  await seen.press();
  await seen.question(2);
  await expect(seen.says).toHaveText('Please answer the new verification question.');
  await seen.press(); // the browser asks for the answer: nothing is sent and the question stays
  await seen.box.fill('3');
  await seen.press();
  await expect.poll(() => seen.sent).toEqual([['t2', '3']]);
});

test('a press loads the question even while another box is still empty', async ({ page }) => {
  const seen = await open(page, (n) => (n === 1 ? 'down' : null));
  await expect(seen.says).toContainText('Unable to load');
  await page.locator('#email').fill('');
  await seen.press();
  await seen.question(2);
});

test('a drop during the sign-up can be put right with the button', async ({ page }) => {
  const seen = await open(page, (n) => (n === 2 ? 'down' : null));
  await seen.question(1);
  await seen.box.fill('2');
  seen.reply = 'down';
  await seen.press();
  await expect(seen.says).toContainText('Unable to reach');
  await expect(seen.box).toHaveValue('');
  await seen.press();
  await seen.question(3);
  await expect(seen.says).not.toContainText('Unable');
});

test('the "Unable to load" words go when a later question loads by itself', async ({ page }) => {
  const seen = await open(page, (n) => (n === 1 ? 'down' : null));
  await expect(seen.says).toContainText('Unable to load');
  await page.clock.runFor(291 * 1000);
  await seen.question(2);
  await expect(seen.says).toHaveCount(0);
});

test('a typed answer that is cleared because the question was renewed is said in words', async ({ page }) => {
  const seen = await open(page, () => null);
  await seen.question(1);
  await seen.box.fill('2');
  await page.clock.runFor(291 * 1000);
  await seen.question(2);
  await expect(seen.box).toHaveValue('');
  await expect(seen.says).toContainText('your answer was cleared');
});

test('repeated presses on a slow link keep the question that is on its way', async ({ page }) => {
  let arrive;
  const seen = await open(page, (n) => (n === 1 ? new Promise((done) => { arrive = done; }) : new Promise(() => {})));
  for (let i = 0; i < 4; i += 1) {
    await seen.box.fill('1');
    await seen.press();
  }
  expect(seen.asked).toBe(1);
  arrive();
  await seen.question(1);
  await expect(seen.says).toContainText('your answer was cleared');
});

test('a question that never arrives can be asked for again after 30 seconds', async ({ page }) => {
  const seen = await open(page, (n) => (n === 1 ? new Promise(() => {}) : null));
  await seen.press();
  expect(seen.asked).toBe(1);
  await page.clock.runFor(31 * 1000);
  await seen.press();
  await seen.question(2);
});
