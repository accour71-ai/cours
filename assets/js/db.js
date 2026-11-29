'use strict';

// ---------- طبقة التخزين ----------
// وضع الخادم المحلي: يقرأ الملفات من مجلد الموقع مباشرة (server.py).
// الوضع الثابت (GitHub Pages): يقرأ catalog.json المولّد تلقائياً عند النشر.
// في الوضع الثابت الموقع للقراءة فقط، والإضافة تتم بوضع PDF في المجلد.

const STATIC_MODE = !!(window.PLATFORM_STATIC);

function authHeaders() {
  let token = '';
  try { token = sessionStorage.getItem('lp-admin-token') || ''; } catch (e) {}
  return token ? { 'X-Admin-Token': token } : {};
}

function apiFetch(url, options) {
  const opts = Object.assign({}, options || {});
  opts.headers = Object.assign({}, authHeaders(), opts.headers || {});
  return fetch(url, opts).then(function (res) {
    if (res.status === 401) throw new Error('unauthorized');
    if (!res.ok) throw new Error('http_' + res.status);
    return res.json();
  });
}

function readOnlyError() {
  return Promise.reject(new Error('read_only_site'));
}

function mapRecords(data) {
  return (data.files || []).map(function (f) {
    return {
      id: f.id,
      name: f.name,
      title: f.title || null,
      subject: f.subject || null,
      category: f.category || null,
      size: f.size,
      date: f.date,
      url: f.url || ('/files/' + encodeURIComponent(f.name))
    };
  });
}

function dbGetAll() {
  if (STATIC_MODE) {
    return fetch('catalog.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.json();
      })
      .then(mapRecords);
  }
  return apiFetch('/api/files', { cache: 'no-store' }).then(mapRecords);
}

function dbPut(record) {
  if (STATIC_MODE) return readOnlyError();

  // رفع ملف جديد من المتصفح إلى مجلد الموقع
  if (record && record.blob) {
    const form = new FormData();
    form.append('file', record.blob, record.name || (record.title || 'ملف') + '.pdf');
    if (record.subject) form.append('subject', record.subject);
    if (record.category) form.append('category', record.category);
    return apiFetch('/api/upload', { method: 'POST', body: form });
  }
  // تعديل بيانات ملف موجود
  return apiFetch('/api/meta', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: record.name || record.id,
      title: record.title,
      subject: record.subject,
      category: record.category
    })
  });
}

function dbDelete(id) {
  if (STATIC_MODE) return readOnlyError();
  return apiFetch('/api/files/' + encodeURIComponent(id), { method: 'DELETE' });
}

function dbClear() {
  if (STATIC_MODE) return readOnlyError();
  return apiFetch('/api/clear', { method: 'POST' });
}

function dbCheckAuth(token) {
  if (STATIC_MODE) return Promise.resolve(false);
  return fetch('/api/auth', {
    headers: token ? { 'X-Admin-Token': token } : {}
  }).then(function (res) { return res.ok && res.json(); })
    .then(function (data) { return !!(data && data.ok); })
    .catch(function () { return false; });
}
