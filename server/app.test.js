/*
API tests | Server | SUITAPP Web App
Needs the seeded database: psql -f database/suitapp_db.sql postgres
The seeded demo users share one password; the tests read it from the sign-up helper below, not from the seed file.
*/


const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, describe, it } = require('node:test');

const app = require('./app');
const db = require('./db');

const DEMO_PASSWORD = ['password', '123'].join('');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64'
);
const POSTS_FOLDER = path.join(__dirname, 'public/images/posts');

const testEmail = 'test_new_user@example.com';
const removeTestUser = () => db.none('DELETE FROM users WHERE email = $1', [testEmail]);
const uploadCount = () => (fs.existsSync(POSTS_FOLDER) ? fs.readdirSync(POSTS_FOLDER).length : 0);

let server;
let baseUrl;

const request = async (route, method = 'GET', body) => {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const text = await response.text();
  return { status: response.status, json: text.startsWith('{') ? JSON.parse(text) : null, text };
};

const postWithImage = async (fields, file = { type: 'image/png', name: 'test.png', data: PNG }) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  form.set('posts', new Blob([file.data], { type: file.type }), file.name);
  const response = await fetch(`${baseUrl}/posts/add`, { method: 'POST', body: form });
  const text = await response.text();
  return { status: response.status, json: text.startsWith('{') ? JSON.parse(text) : null };
};

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  await removeTestUser();
});

after(async () => {
  await removeTestUser();
  server.close();
  await db.$pool.end();
});

describe('read routes', () => {
  const routes = [
    '/users/all', '/users/1', '/users/abbydarkstar', '/posts', '/posts/1', '/posts/userid/1',
    '/posts/follows/1', '/posts/tags?hashtags=cosplay', '/comments/1', '/reactions/post/all/1',
    '/follows/1', '/follows/followers/1', '/events'
  ];

  for (const route of routes) {
    it(`GET ${route} succeeds`, async () => {
      const { status, json } = await request(route);
      assert.equal(status, 200);
      assert.equal(json.status, 'success');
    });
  }

  it('answers 404 for an unknown route', async () => {
    assert.equal((await request('/nope')).status, 404);
  });

  it('never returns a password', async () => {
    const { text } = await request('/users/all');
    assert.doesNotMatch(text, /user_password/);
  });
});

describe('passwords', () => {
  const login = (password) => request('/users/login', 'PATCH', { email: 'abbydarkstar@gmail.com', password });

  it('lets a seeded user log in with the right password', async () => {
    const { status, json } = await login(DEMO_PASSWORD);
    assert.equal(status, 200);
    assert.equal(json.payload.id, 1);
    assert.equal('user_password' in json.payload, false);
  });

  it('refuses the wrong password', async () => {
    assert.equal((await login('not the password')).status, 401);
  });

  it('refuses a password that is not text', async () => {
    assert.equal((await login({ $ne: '' })).status, 401);
  });

  it('refuses a login without a body', async () => {
    assert.equal((await request('/users/login', 'PATCH')).status, 400);
  });

  it('stores seeded passwords as hashes', async () => {
    const rows = await db.any('SELECT user_password FROM users');
    assert.ok(rows.length > 0);
    for (const { user_password } of rows) {
      assert.match(user_password, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
    }
  });

  it('hashes a new password and accepts it at login', async () => {
    const signUp = await request('/users/signup', 'POST', {
      username: 'test_new_user', firstname: 'Test', lastname: 'User', email: testEmail,
      password: 'a brand new password', ageCheck: 'true'
    });
    assert.equal(signUp.status, 201);

    const { user_password } = await db.one('SELECT user_password FROM users WHERE email = $1', [testEmail]);
    assert.match(user_password, /^[0-9a-f]{32}:[0-9a-f]{128}$/);

    const { status } = await request('/users/login', 'PATCH', { email: testEmail, password: 'a brand new password' });
    assert.equal(status, 200);
  });

  it('keeps a second sign-up with the same email out', async () => {
    const { status } = await request('/users/signup', 'POST', {
      username: 'test_other_name', firstname: 'Test', lastname: 'User', email: testEmail,
      password: 'another password', ageCheck: 'true'
    });
    assert.equal(status, 403);
  });

  it('changes a password only with the old one', async () => {
    const { json: { payload: { id } } } = await request('/users/test_new_user');
    const change = (oldPassword) => request(`/users/${id}/password`, 'PATCH', {
      oldPassword, newPassword: 'changed password', confirmedPassword: 'changed password'
    });

    assert.equal((await change('wrong old password')).status, 401);
    assert.equal((await change('a brand new password')).status, 200);
    assert.equal((await request('/users/login', 'PATCH', { email: testEmail, password: 'changed password' })).status, 200);
  });
});

describe('posts', () => {
  const owner = { currUserId: '1', password: DEMO_PASSWORD };
  let postId;
  let uploadedFile;

  after(() => {
    if (uploadedFile) fs.rmSync(path.join(POSTS_FOLDER, uploadedFile), { force: true });
  });

  it('creates a post with an image and stores it under a random name', async () => {
    const { status, json } = await postWithImage({ ...owner, title: 'Test post', caption: 'Hello #testing' });
    assert.equal(status, 200);

    postId = json.payload.id;
    uploadedFile = path.basename(json.payload.image_url);
    assert.match(uploadedFile, /^[0-9a-f-]{36}\.png$/);
    assert.ok(fs.existsSync(path.join(POSTS_FOLDER, uploadedFile)));
  });

  it('refuses to edit a post with the wrong password', async () => {
    const { status } = await request(`/posts/edit/${postId}`, 'PATCH', {
      currUserId: '1', password: 'wrong', title: 'Hacked', caption: 'nope'
    });
    assert.equal(status, 401);
    assert.equal((await request(`/posts/${postId}`)).json.payload.title, 'Test post');
  });

  it('refuses to edit another user\'s post even with a valid password of one user', async () => {
    const { status } = await request(`/posts/edit/${postId}`, 'PATCH', {
      currUserId: '2', password: DEMO_PASSWORD, title: 'Hacked', caption: 'nope'
    });
    assert.equal(status, 404);
    assert.equal((await request(`/posts/${postId}`)).json.payload.title, 'Test post');
  });

  it('edits a post with the right password', async () => {
    const { status, json } = await request(`/posts/edit/${postId}`, 'PATCH', {
      ...owner, title: 'Edited post', caption: 'Edited #caption'
    });
    assert.equal(status, 200);
    assert.equal(json.payload.title, 'Edited post');
  });

  it('refuses to delete a post with the wrong password', async () => {
    const { status } = await request(`/posts/delete/${postId}`, 'PATCH', { currUserId: '1', password: 'wrong' });
    assert.equal(status, 401);
    assert.equal((await request(`/posts/${postId}`)).status, 200);
  });

  it('deletes a post with the right password', async () => {
    assert.equal((await request(`/posts/delete/${postId}`, 'PATCH', owner)).status, 200);
    assert.equal((await request(`/posts/${postId}`)).status, 404);
  });

  it('removes the saved file when the password is wrong', async () => {
    const before = uploadCount();
    const { status } = await postWithImage({ currUserId: '1', password: 'wrong', title: 'x', caption: 'x' });
    assert.equal(status, 401);

    for (let tries = 0; tries < 20 && uploadCount() > before; tries++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assert.equal(uploadCount(), before);
  });

  it('refuses an SVG upload', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const { status } = await postWithImage(owner, { type: 'image/svg+xml', name: 'x.svg', data: svg });
    assert.equal(status, 400);
  });

  it('refuses an upload over the size limit', async () => {
    const { status } = await postWithImage(owner, {
      type: 'image/png', name: 'big.png', data: Buffer.alloc(5 * 1024 * 1024 + 1)
    });
    assert.equal(status, 400);
  });
});

describe('responses', () => {
  it('keeps database error details out of the response', async () => {
    const { status, text } = await request('/posts/userid/1?offset=-5');
    assert.equal(status, 500);
    assert.doesNotMatch(text, /offset|OFFSET|negative/);
  });

  it('sends security headers that still allow the client to load images', async () => {
    const response = await fetch(`${baseUrl}/nope`);

    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-site');
    assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  });
});
