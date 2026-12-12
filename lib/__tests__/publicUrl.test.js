import { test } from 'node:test';
import assert from 'node:assert/strict';

import { publicOrigin, publicUrl } from '../publicUrl.js';

const behindProxy = { url: 'http://localhost:3001/resources/file/abc' };

test('redirects use the site address, not the container address behind Coolify', () => {
  const env = { NEXT_PUBLIC_SITE_URL: 'https://www.teracomsolutions.com.au' };
  assert.equal(publicUrl('/account/signup?next=%2Fx', behindProxy, env).toString(),
    'https://www.teracomsolutions.com.au/account/signup?next=%2Fx');
  assert.equal(publicOrigin(behindProxy, { NEXT_PUBLIC_SITE_URL: 'https://www.luneva.com.au/' }), 'https://www.luneva.com.au');
});

test('falls back to the request address when the setting is unset, local or malformed', () => {
  for (const value of [undefined, '', 'http://localhost:3001', 'http://127.0.0.1:3001', 'not a url']) {
    assert.equal(publicOrigin(behindProxy, { NEXT_PUBLIC_SITE_URL: value }), 'http://localhost:3001');
  }
});
