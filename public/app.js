'use strict';

const byId = id => document.getElementById(id);
let token = null;
let busy = false;

function statusMessage(message, error = false) {
  byId('status').textContent = message;
  byId('status').classList.toggle('error', error);
}

function endSession(message) {
  token = null;
  byId('workspace').hidden = true;
  byId('adminPanel').hidden = true;
  byId('adminPanel').reset();
  byId('filter').reset();
  byId('mode').value = 'rest';
  byId('books').replaceChildren();
  byId('account').textContent = 'Belum login';
  byId('logout').hidden = true;
  byId('signIn').hidden = false;
  byId('notice').textContent = message;
}

async function request(path, payload) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (payload) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {
    method: payload || path === '/auth/logout' ? 'POST' : 'GET',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000)
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (response.status === 401 && token) endSession('Sesi berakhir. Silakan login kembali.');
  if (result.errors?.length) throw Error(result.errors[0].message);
  if (!response.ok) throw Error(result.error?.message || 'HTTP ' + response.status);
  return result.data;
}

function renderBooks(items) {
  for (const item of items) {
    const row = document.createElement('li');
    const title = document.createElement('span');
    const availability = document.createElement('small');
    title.textContent = item.judul;
    availability.textContent = item.tersedia ? 'Tersedia' : 'Tidak tersedia';
    availability.classList.toggle('out', !item.tersedia);
    row.append(title, availability);
    byId('books').append(row);
  }
  const mode = byId('mode').selectedOptions[0].textContent;
  statusMessage(items.length ? items.length + ' buku ditemukan melalui ' + mode + '.' : 'Tidak ada buku yang cocok.');
}

async function loadBooks() {
  const q = byId('search').value.trim();
  byId('books').replaceChildren();
  statusMessage('Memuat katalog…');
  if (byId('mode').value === 'rest') {
    renderBooks(await request('/api/buku?q=' + encodeURIComponent(q)));
  } else {
    const query = 'query Katalog($q: String) { buku(q: $q) { id judul tersedia } }';
    const data = await request('/graphql', { query, variables: { q } });
    renderBooks(data.buku);
  }
}

async function signIn() {
  byId('notice').textContent = 'Memeriksa akun…';
  const username = byId('username').value;
  const password = byId('password').value;
  byId('password').value = '';
  const data = await request('/auth/login', { username, password });
  token = data.access_token;
  byId('account').textContent = data.role === 'admin' ? 'Admin' : 'Pembaca';
  byId('signIn').hidden = true;
  byId('logout').hidden = false;
  byId('workspace').hidden = false;
  byId('adminPanel').hidden = data.role !== 'admin';
  await loadBooks();
}

async function addBook() {
  const input = { judul: byId('judul').value.trim(), tersedia: byId('tersedia').checked };
  if (!input.judul) throw Error('Masukkan judul buku.');
  if (byId('mode').value === 'rest') {
    await request('/api/buku', input);
  } else {
    const query = 'mutation Tambah($input: BukuInput!) { tambahBuku(input: $input) { id } }';
    await request('/graphql', { query, variables: { input } });
  }
  byId('adminPanel').reset();
  byId('filter').reset();
  await loadBooks();
}

async function logout() {
  try {
    await request('/auth/logout');
    endSession('Anda sudah logout.');
  } catch {
    endSession('Token lokal dihapus. Pencabutan sesi di server belum terkonfirmasi.');
  }
}

// Jalankan satu operasi per waktu agar respons lama tidak menimpa mode atau sesi baru.
function bind(id, eventName, action) {
  byId(id).addEventListener(eventName, async event => {
    event.preventDefault();
    if (busy || (!token && action !== signIn)) return;
    busy = true;
    const controls = document.querySelectorAll('input, select, button');
    controls.forEach(control => { control.disabled = true; });
    try {
      await action();
    } catch (error) {
      if (token) statusMessage(error.message, true);
      else if (action === signIn) byId('notice').textContent = error.message;
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
      byId('load').disabled = !token;
    }
  });
}

bind('signIn', 'submit', signIn);
bind('logout', 'click', logout);
bind('filter', 'submit', loadBooks);
bind('mode', 'change', loadBooks);
bind('adminPanel', 'submit', addBook);
