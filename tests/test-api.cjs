'use strict';

const base = 'https://localhost:' + (process.env.PORT || 3543);
const results = [];

async function send(method, path, token, body) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method, headers, signal: AbortSignal.timeout(5000),
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  return {
    status: response.status,
    data: payload?.data,
    code: payload?.error?.code || payload?.errors?.[0]?.extensions?.code,
    location: response.headers.get('location'),
    empty: text === ''
  };
}

function check(name, result, expected, detail, code) {
  const ok = result.status === expected && result.code === code && Boolean(detail);
  const actual = [result.status, result.code].filter(Boolean).join(' ');
  const target = [expected, code].filter(Boolean).join(' ');
  results.push({ name, target, actual, ok });
  console.log([ok ? 'PASS' : 'FAIL', name, actual, 'harapan ' + target].join(' | '));
}

async function login(username, password, role) {
  const result = await send('POST', '/auth/login', null, { username, password });
  const session = result.data;
  check('Login ' + username, result, 200, session?.role === role &&
    session.token_type === 'Bearer' && session.expires_in === 900 && session.access_token);
  if (!session?.access_token) throw Error('Login gagal untuk ' + username);
  return session.access_token;
}

function gql(token, query, variables) {
  return send('POST', '/graphql', token, { query, variables });
}

const listQuery = 'query Katalog($q:String){buku(q:$q){id judul tersedia}}';
const addQuery = 'mutation Tambah($input:BukuInput!){tambahBuku(input:$input){id judul tersedia}}';
const input = { judul: 'Buku Uji Integrasi', tersedia: true };

async function main() {
  const health = await fetch(base + '/health', { signal: AbortSignal.timeout(5000) });
  check('Health', health, 200, (await health.json()).status === 'ok');
  check('REST tanpa token', await send('GET', '/api/buku'), 401, true, 'TOKEN_REQUIRED');
  check('GraphQL tanpa token', await gql(null, listQuery), 401, true, 'TOKEN_REQUIRED');
  const reader = await login('pembaca', process.env.READER_PASSWORD, 'reader');
  const before = await send('GET', '/api/buku', reader);
  check('REST baca pembaca', before, 200, Array.isArray(before.data));
  const blocked = await send('POST', '/api/buku', reader, input);
  check('REST tambah pembaca', blocked, 403, true, 'FORBIDDEN');
  const query = await gql(reader, listQuery);
  const rows = before.data.map(book => ({ ...book, id: String(book.id) }));
  check('GraphQL sama dengan REST', query, 200,
    JSON.stringify(query.data?.buku) === JSON.stringify(rows));
  const denied = await gql(reader, addQuery, { input });
  check('Mutation pembaca', denied, 200, denied.data === null, 'FORBIDDEN');
  const after = await send('GET', '/api/buku', reader);
  check('Data tetap setelah penolakan', after, 200,
    JSON.stringify(before.data) === JSON.stringify(after.data));

  const admin = await login('admin', process.env.ADMIN_PASSWORD, 'admin');
  const made = await gql(admin, addQuery, { input });
  const id = made.data?.tambahBuku?.id;
  check('GraphQL tambah admin', made, 200, id && made.data.tambahBuku.judul === input.judul);
  if (id) {
    const detail = await send('GET', '/api/buku/' + id, reader);
    check('REST baca hasil GraphQL', detail, 200,
      detail.data?.judul === input.judul && detail.data.tersedia === true);
    const removed = await send('DELETE', '/api/buku/' + id, admin);
    check('REST hapus admin', removed, 204, removed.empty);
    const absent = await gql(reader, 'query($id:ID!){detailBuku(id:$id){id}}', { id });
    check('Detail setelah dihapus', absent, 200, absent.data?.detailBuku === null);
  }
  const created = await send('POST', '/api/buku', admin, input);
  const key = created.data?.id;
  check('REST tambah dan Location', created, 201, key && created.location === '/api/buku/' + key);
  if (key) {
    const path = '/api/buku/' + key;
    const edit = await send('PUT', path, admin, { ...input, tersedia: false });
    check('REST ubah ketersediaan', edit, 200, edit.data?.tersedia === false);
    const found = await gql(reader, listQuery, { q: 'uji integrasi' });
    check('GraphQL baca hasil REST', found, 200,
      found.data?.buku.some(book => book.id === String(key) && !book.tersedia));
    const update = await gql(admin,
      'mutation($key:ID!,$input:BukuInput!){ubahBuku(id:$key,input:$input){tersedia}}', { key, input });
    check('GraphQL ubah', update, 200, update.data?.ubahBuku?.tersedia);
    const deleted = await gql(admin, 'mutation($key:ID!){hapusBuku(id:$key)}', { key });
    check('GraphQL hapus', deleted, 200, deleted.data?.hapusBuku);
    check('REST setelah dihapus', await send('GET', path, reader), 404, true, 'BOOK_NOT_FOUND');
  }

  check('Variabel GraphQL salah', await gql(admin, listQuery, { q: 42 }), 400, true, 'GRAPHQL_ERROR');
  check('Dokumen terlalu panjang', await gql(admin, 'x'.repeat(2001)), 400, true, 'INVALID_GRAPHQL_REQUEST');
  check('Batas jumlah field', await gql(admin, '{buku{' + 'id '.repeat(26) + '}}'), 400, true, 'QUERY_TOO_COMPLEX');
  for (const [name, change] of [['Judul kosong', { judul: ' ' }], ['Tipe string', { tersedia: 'true' }], ['ID tambahan', { id: 9 }]]) {
    check(name, await send('POST', '/api/buku', admin, { ...input, ...change }), 400, true, 'INVALID_BOOK');
  }
  check('JSON rusak', await send('POST', '/api/buku', admin, '{'), 400, true, 'INVALID_JSON');
  check('Body di atas 10 KB', await send('POST', '/api/buku', admin, { judul: 'x'.repeat(11000) }),
    413, true, 'PAYLOAD_TOO_LARGE');
  check('ID tidak valid', await send('GET', '/api/buku/01', admin), 400, true, 'INVALID_ID');
  const finalList = await send('GET', '/api/buku', reader);
  check('Katalog kembali seperti awal', finalList, 200,
    JSON.stringify(before.data) === JSON.stringify(finalList.data));
  for (const [name, token] of [['pembaca', reader], ['admin', admin]]) {
    const out = await send('POST', '/auth/logout', token);
    check('Logout ' + name, out, 204, out.empty);
    check('Token lama ' + name, await send('GET', '/api/buku', token), 401, true, 'INVALID_TOKEN');
  }
  const passed = results.filter(row => row.ok).length;
  console.log('HASIL: ' + passed + '/' + results.length + ' PASS');
  if (passed !== results.length) process.exitCode = 1;
}

main().catch(error => {
  console.error('Pengujian terhenti:', error.cause?.code || error.message);
  process.exitCode = 1;
});
