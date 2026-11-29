'use strict';

// ============================================================
// منصة الدروس والتمارين — التطبيق الرئيسي (مكتبة مشتركة على الخادم)
// ============================================================

const SUBJECTS = [
  { id: 'math',    name: 'الرياضيات',            color: '#2563eb', icon: '📐' },
  { id: 'physics', name: 'الفيزياء والكيمياء',   color: '#7c3aed', icon: '⚛️' },
  { id: 'science', name: 'علوم الحياة والأرض',   color: '#16a34a', icon: '🔬' },
  { id: 'social',  name: 'الاجتماعيات',          color: '#ea580c', icon: '🌍' },
  { id: 'islam',   name: 'التربية الإسلامية',    color: '#0f766e', icon: '🕌' },
  { id: 'french',  name: 'اللغة الفرنسية',       color: '#db2777', icon: '💬' },
  { id: 'arabic',  name: 'اللغة العربية',        color: '#dc2626', icon: '📖' },
  { id: 'philo',   name: 'الفلسفة',              color: '#475569', icon: '💭' }
];

const CATEGORIES = [
  { id: 'lesson',   name: 'دروس' },
  { id: 'exercise', name: 'تمارين' },
  { id: 'exam',     name: 'فروض وامتحانات' },
  { id: 'summary',  name: 'ملخصات' },
  { id: 'other',    name: 'أخرى' }
];

const SUBJECT_KEYWORDS = {
  math:    ['رياضيات', 'رياضي', 'حساب', 'دوال', 'هندسة', 'math'],
  physics: ['فيزياء', 'physique', 'كيمياء', 'chimie', 'ميكانيك', 'كهرباء', 'طاقة', 'ذرة'],
  science: ['علوم', 'sciences', 'svt', 'أحياء', 'الاحياء', 'جيولوجيا', 'طبيعة', 'خلية', 'وراثة'],
  social:  ['اجتماعيات', 'تاريخ', 'جغرافيا', 'histoire', 'geographie', 'جغرافية', 'مدنية'],
  islam:   ['إسلامية', 'اسلامية', 'اسلام', 'قرآن', 'قران', 'فقه', 'توحيد', 'سيرة', 'عقيدة'],
  french:  ['فرنسية', 'français', 'francais', 'française', 'francaise', 'texte', 'production'],
  arabic:  ['عربية', 'العربية', 'arabic', 'نصوص', 'قراءة', 'بلاغة', 'نحو', 'إعراب', 'اعراب', 'شعر'],
  philo:   ['فلسفة', 'فلسفي', 'philo', 'مفهوم', 'الحجاج', 'الشغل']
};

const CATEGORY_KEYWORDS = {
  lesson:   ['درس', 'دروس', 'cours', 'الدرس', 'مفهوم'],
  exercise: ['تمرين', 'تمارين', 'exercice', 'exo', 'تطبيق', 'سلسلة', 'تمارين'],
  exam:     ['فرض', 'فروض', 'امتحان', 'اختبار', 'devoir', 'controle', 'الوطني', 'الجهوي', 'مباراة'],
  summary:  ['ملخص', 'ملخصات', 'خلاصة', 'fiche', 'تلخيص']
};

const DEFAULT_CATEGORY = 'lesson';

// ---------- State ----------
const state = {
  files: [],
  subject: 'all',
  category: 'all',
  search: '',
  sort: 'newest',
  uploadItems: [],
  editId: null,
  deleteId: null,
  currentViewId: null,
  isAdmin: false
};

// ---------- Helpers ----------
const $ = function (sel) { return document.querySelector(sel); };
const $$ = function (sel) { return Array.from(document.querySelectorAll(sel)); };

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function genId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

function fmtSize(bytes) {
  if (bytes == null || isNaN(bytes)) return '—';
  const kb = bytes / 1024;
  if (kb < 1024) return kb.toFixed(1) + ' ك.ب';
  const mb = kb / 1024;
  if (mb < 1024) return mb.toFixed(1) + ' م.ب';
  return (mb / 1024).toFixed(2) + ' ج.ب';
}

function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const opts = { year: 'numeric', month: 'short', day: 'numeric' };
  const date = d.toLocaleDateString('ar', opts);
  const time = d.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return 'اليوم ' + time;
  return date + ' • ' + time;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt;
  let g = ((n >> 8) & 0xff) + amt;
  let b = (n & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function subjectOf(id) {
  return SUBJECTS.find(function (s) { return s.id === id; }) || SUBJECTS[0];
}

function categoryOf(id) {
  return CATEGORIES.find(function (c) { return c.id === id; }) || CATEGORIES[0];
}

function detectSubject(name) {
  const lower = name.toLowerCase();
  for (const s of SUBJECTS) {
    const words = SUBJECT_KEYWORDS[s.id] || [];
    for (const w of words) {
      if (lower.indexOf(w.toLowerCase()) !== -1) return s.id;
    }
  }
  return 'other';
}

function detectCategory(name) {
  const lower = name.toLowerCase();
  for (const c of CATEGORIES) {
    if (c.id === 'other') continue;
    const words = CATEGORY_KEYWORDS[c.id] || [];
    for (const w of words) {
      if (lower.indexOf(w.toLowerCase()) !== -1) return c.id;
    }
  }
  return DEFAULT_CATEGORY;
}

function titleFromName(name) {
  return String(name).replace(/\.pdf$/i, '').replace(/\.PDF$/i, '') || 'ملف بدون عنوان';
}

// ---------- Icons ----------
const ICONS = {
  eye: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  download: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
};

// ---------- Toast ----------
let _toastTimer = null;
function toast(msg, isError) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.toggle('toast-error', !!isError);
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 3200);
}

function friendlyError(err) {
  if (err && err.message === 'read_only_site') {
    return 'هذا الموقع للقراءة فقط — أضف الملفات إلى مجلد الموقع على الكمبيوتر';
  }
  if (err && err.message === 'unauthorized') return 'رمز الإدارة غير صحيح أو منتهي';
  return (err && err.message) || 'خطأ غير معروف';
}

// ---------- Modals ----------
function openModal(id) {
  const el = $('#' + id);
  if (!el) return;
  el.classList.remove('hidden');
  document.body.classList.add('modal-open');
}
function closeModal(id) {
  const el = $('#' + id);
  if (!el) return;
  el.classList.add('hidden');
  if (!$$('.modal-overlay:not(.hidden)').length) {
    document.body.classList.remove('modal-open');
  }
  if (id === 'viewerModal') clearViewer();
}

// ---------- Render: sidebar subjects ----------
function renderSubjects() {
  const nav = $('#subjectNav');
  const counts = {};
  state.files.forEach(function (f) {
    counts[f.subject] = (counts[f.subject] || 0) + 1;
  });
  let html = '<button type="button" class="subject-nav-item' + (state.subject === 'all' ? ' active' : '') + '" data-subject="all">' +
    '<span class="subj-icon">🗂️</span><span class="subj-name">كل المواد</span><span class="subj-count">' + state.files.length + '</span></button>';
  SUBJECTS.forEach(function (s) {
    const c = counts[s.id] || 0;
    html += '<button type="button" class="subject-nav-item' + (state.subject === s.id ? ' active' : '') + '" data-subject="' + s.id + '" style="--sc:' + s.color + '">' +
      '<span class="subj-icon">' + s.icon + '</span><span class="subj-name">' + s.name + '</span><span class="subj-count">' + c + '</span></button>';
  });
  nav.innerHTML = html;
}

// ---------- Render: category tabs ----------
function renderCategoryTabs() {
  const wrap = $('#categoryTabs');
  let html = '<button type="button" class="cat-tab' + (state.category === 'all' ? ' active' : '') + '" data-category="all">الكل</button>';
  CATEGORIES.forEach(function (c) {
    html += '<button type="button" class="cat-tab' + (state.category === c.id ? ' active' : '') + '" data-category="' + c.id + '">' + c.name + '</button>';
  });
  wrap.innerHTML = html;
}

// ---------- Filtering & sorting ----------
function getFiltered() {
  let list = state.files.slice();
  if (state.subject !== 'all') {
    list = list.filter(function (f) { return f.subject === state.subject; });
  }
  if (state.category !== 'all') {
    list = list.filter(function (f) { return f.category === state.category; });
  }
  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter(function (f) {
      return String(f.title).toLowerCase().indexOf(q) !== -1 ||
        subjectOf(f.subject).name.toLowerCase().indexOf(q) !== -1 ||
        categoryOf(f.category).name.toLowerCase().indexOf(q) !== -1;
    });
  }
  if (state.sort === 'newest') list.sort(function (a, b) { return (b.date || 0) - (a.date || 0); });
  else if (state.sort === 'oldest') list.sort(function (a, b) { return (a.date || 0) - (b.date || 0); });
  else list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title), 'ar'); });
  return list;
}

// ---------- Card ----------
function cardHTML(f) {
  const s = subjectOf(f.subject);
  const c = categoryOf(f.category);
  return '<article class="file-card" data-id="' + f.id + '" style="--sc:' + s.color + '">' +
    '<button type="button" class="card-thumb" data-action="view" title="فتح الملف" style="background:linear-gradient(135deg,' + s.color + ',' + shade(s.color, -35) + ')">' +
      '<span class="thumb-pdf">PDF</span>' +
      '<span class="thumb-title">' + escapeHtml(f.title) + '</span>' +
    '</button>' +
    '<div class="card-body">' +
      '<h3 class="card-title" title="' + escapeHtml(f.title) + '">' + escapeHtml(f.title) + '</h3>' +
      '<div class="card-tags">' +
        '<span class="tag subject-tag" style="color:' + s.color + ';background:' + s.color + '1a">' + s.icon + ' ' + s.name + '</span>' +
        '<span class="tag category-tag">' + c.name + '</span>' +
      '</div>' +
      '<div class="card-meta"><span>' + fmtSize(f.size) + '</span><span>' + fmtDate(f.date) + '</span></div>' +
      '<div class="card-actions">' +
        '<button type="button" class="icon-btn" data-action="view" title="فتح">' + ICONS.eye + '</button>' +
        '<button type="button" class="icon-btn" data-action="download" title="تحميل">' + ICONS.download + '</button>' +
        (state.isAdmin
          ? '<button type="button" class="icon-btn" data-action="edit" title="تعديل">' + ICONS.edit + '</button>' +
            '<button type="button" class="icon-btn danger" data-action="delete" title="حذف">' + ICONS.trash + '</button>'
          : '') +
      '</div>' +
    '</div>' +
  '</article>';
}

function renderGrid() {
  const list = getFiltered();
  const grid = $('#filesGrid');
  const empty = $('#emptyState');
  const info = $('#resultInfo');

  if (!list.length) {
    grid.classList.add('hidden');
    empty.classList.remove('hidden');
    if (state.files.length === 0) {
      $('#emptyTitle').textContent = 'لا توجد ملفات بعد';
      $('#emptyText').textContent = 'ضع ملفات PDF في مجلد الموقع على الكمبيوتر، وستظهر هنا تلقائياً خلال ثوانٍ.';
    } else {
      $('#emptyTitle').textContent = 'لا نتائج مطابقة';
      $('#emptyText').textContent = 'جرّب تغيير البحث أو التصنيفات.';
    }
    info.textContent = '';
    return;
  }

  grid.classList.remove('hidden');
  empty.classList.add('hidden');
  grid.innerHTML = list.map(cardHTML).join('');
  info.textContent = 'عدد الملفات: ' + list.length + (list.length !== state.files.length ? ' من أصل ' + state.files.length : '');
}

// ---------- Refresh ----------
function refresh() {
  renderSubjects();
  renderGrid();
  updateStorageInfo();
}

// ---------- Upload ----------
function handleFiles(fileList) {
  const files = Array.from(fileList || []).filter(function (f) {
    return f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
  });
  if (!files.length) {
    toast('يرجى اختيار ملفات بصيغة PDF', true);
    return;
  }
  const rows = $('#uploadRows');
  rows.innerHTML = '';
  state.uploadItems = [];

  const subjectOptions = SUBJECTS.map(function (s) {
    return '<option value="' + s.id + '">' + s.name + '</option>';
  }).join('') + '<option value="other">أخرى</option>';

  const categoryOptions = CATEGORIES.map(function (c) {
    return '<option value="' + c.id + '">' + c.name + '</option>';
  }).join('');

  files.forEach(function (file, i) {
    state.uploadItems.push({ file: file });
    const subj = detectSubject(file.name);
    const cat = detectCategory(file.name);
    const row = document.createElement('div');
    row.className = 'upload-row';
    row.dataset.idx = i;
    row.innerHTML =
      '<div class="u-file"><div class="u-file-icon">📄</div><div class="u-file-meta">' +
        '<div class="u-file-name">' + escapeHtml(file.name) + '</div>' +
        '<div class="u-file-size">' + fmtSize(file.size) + '</div>' +
      '</div></div>' +
      '<div class="u-controls">' +
        '<select class="u-subject" data-idx="' + i + '" aria-label="المادة">' + subjectOptions.replace('<option value="' + subj + '">', '<option value="' + subj + '" selected>') + '</select>' +
        '<select class="u-category" data-idx="' + i + '" aria-label="التصنيف">' + categoryOptions.replace('<option value="' + cat + '">', '<option value="' + cat + '" selected>') + '</select>' +
      '</div>';
    rows.appendChild(row);
  });

  openModal('uploadModal');
}

function saveUpload() {
  const items = state.uploadItems;
  if (!items.length) return;
  const btn = $('#uploadSave');
  btn.disabled = true;
  const records = items.map(function (item, i) {
    const subjSel = $('.u-subject[data-idx="' + i + '"]');
    const catSel = $('.u-category[data-idx="' + i + '"]');
    return {
      id: genId(),
      name: item.file.name,
      title: titleFromName(item.file.name),
      subject: subjSel ? subjSel.value : 'other',
      category: catSel ? catSel.value : DEFAULT_CATEGORY,
      size: item.file.size,
      date: Date.now(),
      type: item.file.type || 'application/pdf',
      blob: item.file
    };
  });

  const promises = records.map(function (r) { return dbPut(r); });
  Promise.all(promises).then(function () {
    state.uploadItems = [];
    $('#uploadRows').innerHTML = '';
    closeModal('uploadModal');
    btn.disabled = false;
    return loadFiles();
  }).then(function () {
    toast('تمت إضافة ' + records.length + ' ملف بنجاح');
  }).catch(function (err) {
    console.error(err);
    btn.disabled = false;
    toast('حدث خطأ أثناء الحفظ: ' + friendlyError(err), true);
  });
}

// ---------- View / Download ----------
function clearViewer() {
  $('#viewerFrame').removeAttribute('src');
  state.currentViewId = null;
}

function openViewer(id) {
  const f = state.files.find(function (x) { return x.id === id; });
  if (!f) return;
  state.currentViewId = id;
  $('#viewerTitle').textContent = f.title;
  $('#viewerFrame').src = f.url;
  openModal('viewerModal');
}

function downloadFile(id) {
  const f = state.files.find(function (x) { return x.id === id; });
  if (!f) return;
  const a = document.createElement('a');
  a.href = f.url;
  a.download = f.name || (f.title + '.pdf');
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function openInNewTab() {
  const f = state.files.find(function (x) { return x.id === state.currentViewId; });
  if (f) window.open(f.url, '_blank');
}

// ---------- Edit ----------
function openEdit(id) {
  const f = state.files.find(function (x) { return x.id === id; });
  if (!f) return;
  state.editId = id;
  $('#editTitle').value = f.title;
  $('#editSubject').value = f.subject;
  $('#editCategory').value = f.category;
  openModal('editModal');
  $('#editTitle').focus();
}

function saveEdit(e) {
  e.preventDefault();
  const id = state.editId;
  const f = state.files.find(function (x) { return x.id === id; });
  if (!f) return;
  const title = $('#editTitle').value.trim();
  if (!title) { toast('العنوان مطلوب', true); return; }
  const updated = Object.assign({}, f, {
    title: title,
    subject: $('#editSubject').value,
    category: $('#editCategory').value
  });
  dbPut(updated).then(function () {
    closeModal('editModal');
    return loadFiles();
  }).then(function () {
    toast('تم حفظ التغييرات');
  }).catch(function (err) {
    toast('تعذر الحفظ: ' + friendlyError(err), true);
  });
}

// ---------- Delete ----------
function askDelete(id) {
  const f = state.files.find(function (x) { return x.id === id; });
  if (!f) return;
  state.deleteId = id;
  $('#confirmText').textContent = 'هل تريد حذف «' + f.title + '»؟ لا يمكن التراجع عن هذه العملية.';
  openModal('confirmModal');
}

function confirmDelete() {
  const id = state.deleteId;
  if (!id) return;
  dbDelete(id).then(function () {
    closeModal('confirmModal');
    if (state.currentViewId === id) clearViewer();
    state.deleteId = null;
    return loadFiles();
  }).then(function () {
    toast('تم حذف الملف');
  }).catch(function (err) {
    toast('تعذر الحذف: ' + friendlyError(err), true);
  });
}

// ---------- Storage info ----------
function updateStorageInfo() {
  const used = state.files.reduce(function (acc, f) { return acc + (f.size || 0); }, 0);
  const str = fmtSize(used) + ' — ' + state.files.length + ' ملف';
  $('#storageInfo').textContent = str;
  $('#storageInfoFull').textContent = 'المكتبة على الخادم: ' + str;
}

// ---------- Backup (export / import) ----------
function blobToBase64(blob) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () {
      const data = reader.result.split(',')[1];
      resolve(data);
    };
    reader.onerror = function () { reject(reader.error); };
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(b64, type) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: type || 'application/pdf' });
}

function exportBackup() {
  const btn = $('#exportBtn');
  btn.disabled = true;
  dbGetAll().then(async function (records) {
    const out = { app: 'lessons-platform', version: 1, exportedAt: new Date().toISOString(), files: [] };
    for (const r of records) {
      const res = await fetch(r.url, { cache: 'no-store' });
      const pdfBlob = await res.blob();
      const data = await blobToBase64(pdfBlob);
      out.files.push({
        id: r.id,
        name: r.name,
        title: r.title,
        subject: r.subject,
        category: r.category,
        size: r.size,
        date: r.date,
        type: r.type || 'application/pdf',
        data: data
      });
    }
    const json = JSON.stringify(out);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'منصة-الدروس-نسخة-احتياطية-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast('تم تصدير النسخة الاحتياطية (' + records.length + ' ملف)');
  }).catch(function (err) {
    console.error(err);
    toast('تعذر التصدير: ' + friendlyError(err), true);
  }).finally(function () {
    btn.disabled = false;
  });
}

function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function () {
    try {
      const data = JSON.parse(reader.result);
      if (!data || data.app !== 'lessons-platform' || !Array.isArray(data.files)) {
        toast('ملف النسخة الاحتياطية غير صالح', true);
        return;
      }
      const btn = $('#importBtn');
      const promises = data.files.map(function (f) {
        const blob = base64ToBlob(f.data, f.type || 'application/pdf');
        return dbPut({
          id: f.id || genId(),
          name: f.name || (f.title || 'ملف مستورد') + '.pdf',
          title: f.title || 'ملف مستورد',
          subject: f.subject || 'other',
          category: f.category || DEFAULT_CATEGORY,
          size: f.size || blob.size,
          date: f.date || Date.now(),
          type: f.type || 'application/pdf',
          blob: blob
        });
      });
      Promise.all(promises).then(function () {
        closeModal('backupModal');
        return loadFiles();
      }).then(function () {
        toast('تم استيراد ' + data.files.length + ' ملف بنجاح');
      }).catch(function (err) {
        toast('تعذر الاستيراد: ' + friendlyError(err), true);
      });
      btn.disabled = false;
    } catch (err) {
      toast('تعذر قراءة الملف: ' + friendlyError(err), true);
    }
  };
  reader.readAsText(file);
  $('#importInput').value = '';
}

function askClearAll() {
  state.deleteId = '__ALL__';
  $('#confirmText').textContent = 'سيتم حذف جميع الملفات (' + state.files.length + ' ملف). هل أنت متأكد؟';
  openModal('confirmModal');
}

function confirmClearAll() {
  dbClear().then(function () {
    closeModal('confirmModal');
    closeModal('backupModal');
    state.deleteId = null;
    return loadFiles();
  }).then(function () {
    toast('تم حذف جميع الملفات');
  }).catch(function (err) {
    toast('تعذر الحذف: ' + friendlyError(err), true);
  });
}

// ---------- Data loading ----------
function loadFiles(silent) {
  return dbGetAll().then(function (records) {
    state.files = records.map(function (r) {
      return Object.assign({}, r, {
        title: r.title || titleFromName(r.name),
        subject: r.subject || detectSubject(r.name || ''),
        category: r.category || detectCategory(r.name || '')
      });
    });
    refresh();
    const sync = $('#syncStatus');
    if (sync) sync.textContent = 'آخر مزامنة: ' + new Date().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }).catch(function (err) {
    if (silent) return;
    console.error(err);
    toast('تعذر تحميل الملفات: ' + friendlyError(err), true);
  });
}

// ---------- وضع الإدارة ----------
function applyAdminMode() {
  $$('[data-admin-only]').forEach(function (el) {
    el.classList.toggle('hidden', !state.isAdmin);
  });
  const label = $('#adminBtn span');
  if (label) label.textContent = state.isAdmin ? 'وضع الإدارة ✓' : 'وضع الإدارة';
  $('#adminBtn').classList.toggle('active', state.isAdmin);
  $('#adminBtn').classList.toggle('hidden', !!STATIC_MODE);
  const foot = $('#appFooterText');
  if (foot) {
    if (STATIC_MODE) {
      foot.textContent = 'الموقع منشور على الإنترنت بشكل دائم — للقراءة فقط. إضافة الملفات تتم من مجلد صاحب الموقع وتُنشر تلقائياً.';
    } else {
      foot.textContent = state.isAdmin
        ? 'أنت في وضع الإدارة: يمكنك إضافة الملفات وتعديلها وحذفها. الملفات المضافة في المجلد تظهر تلقائياً على كل الأجهزة.'
        : 'المكتبة مشتركة على الخادم — أنت تقرأ فقط. أي ملف يضيفه صاحب الموقع في المجلد يظهر هنا تلقائياً.';
    }
  }
  renderGrid();
}

function askAdminToken() {
  const current = sessionStorage.getItem('lp-admin-token') || '';
  const token = window.prompt('أدخل رمز الإدارة الموجود في ملف admin-token.txt على الكمبيوتر:', current);
  if (token === null) return;
  const value = token.trim();
  if (!value) {
    sessionStorage.removeItem('lp-admin-token');
    state.isAdmin = false;
    applyAdminMode();
    return;
  }
  dbCheckAuth(value).then(function (ok) {
    if (!ok) {
      toast('رمز الإدارة غير صحيح', true);
      return;
    }
    sessionStorage.setItem('lp-admin-token', value);
    state.isAdmin = true;
    applyAdminMode();
    loadFiles();
    toast('تم تفعيل وضع الإدارة');
  });
}

function initAdmin() {
  const saved = sessionStorage.getItem('lp-admin-token');
  if (!saved) return applyAdminMode();
  dbCheckAuth(saved).then(function (ok) {
    state.isAdmin = !!ok;
    if (!ok) sessionStorage.removeItem('lp-admin-token');
    applyAdminMode();
  });
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('lp-theme', theme); } catch (e) {}
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('lp-theme'); } catch (e) {}
  if (saved) {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  } else {
    applyTheme('light');
  }
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

// ---------- Init ----------
function initSelects() {
  const subjectOptions = SUBJECTS.map(function (s) {
    return '<option value="' + s.id + '">' + s.name + '</option>';
  }).join('') + '<option value="other">أخرى</option>';
  $('#editSubject').innerHTML = subjectOptions;
  $('#editCategory').innerHTML = CATEGORIES.map(function (c) {
    return '<option value="' + c.id + '">' + c.name + '</option>';
  }).join('');
}

function bindEvents() {
  // Upload
  $('#uploadBtn').addEventListener('click', function () { $('#fileInput').click(); });
  $$('.js-upload-open').forEach(function (b) {
    b.addEventListener('click', function () { $('#fileInput').click(); });
  });
  $('#browseBtn').addEventListener('click', function () { $('#fileInput').click(); });
  $('#fileInput').addEventListener('change', function () { handleFiles(this.files); this.value = ''; });
  $('#uploadSave').addEventListener('click', saveUpload);

  // Drag & drop
  const dz = $('#dropZone');
  ['dragenter', 'dragover'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.add('dragging'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragging'); });
  });
  dz.addEventListener('drop', function (e) { handleFiles(e.dataTransfer.files); });

  // Global window drag & drop (drop PDFs anywhere)
  let dragDepth = 0;
  ['dragenter', 'dragover'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      const types = e.dataTransfer && e.dataTransfer.types;
      if (types && Array.prototype.indexOf.call(types, 'Files') !== -1) {
        e.preventDefault();
        if (ev === 'dragenter') {
          dragDepth++;
          if (dragDepth === 1) document.body.classList.add('drag-over');
        }
      }
    });
  });
  window.addEventListener('dragleave', function (e) {
    const types = e.dataTransfer && e.dataTransfer.types;
    if (types && Array.prototype.indexOf.call(types, 'Files') !== -1) {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) document.body.classList.remove('drag-over');
    }
  });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('drag-over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  // Subject nav
  $('#subjectNav').addEventListener('click', function (e) {
    const btn = e.target.closest('.subject-nav-item');
    if (!btn) return;
    state.subject = btn.dataset.subject;
    renderSubjects();
    renderGrid();
  });

  // Category tabs
  $('#categoryTabs').addEventListener('click', function (e) {
    const btn = e.target.closest('.cat-tab');
    if (!btn) return;
    state.category = btn.dataset.category;
    renderCategoryTabs();
    renderGrid();
  });

  // Search & sort
  $('#searchInput').addEventListener('input', function () { state.search = this.value; renderGrid(); });
  $('#sortSelect').addEventListener('change', function () { state.sort = this.value; renderGrid(); });

  // Grid actions (delegation)
  $('#filesGrid').addEventListener('click', function (e) {
    const btn = e.target.closest('.icon-btn, .card-thumb');
    if (!btn) return;
    const card = btn.closest('.file-card');
    if (!card) return;
    const id = card.dataset.id;
    const action = btn.dataset.action;
    if (action === 'view') openViewer(id);
    else if (action === 'download') downloadFile(id);
    else if (action === 'edit') openEdit(id);
    else if (action === 'delete') askDelete(id);
  });

  // Viewer buttons
  $('#viewerFullscreen').addEventListener('click', openInNewTab);
  $('#viewerDownload').addEventListener('click', function () {
    if (state.currentViewId) downloadFile(state.currentViewId);
  });

  // Edit form
  $('#editForm').addEventListener('submit', saveEdit);

  // Confirm modal
  $('#confirmYes').addEventListener('click', function () {
    if (state.deleteId === '__ALL__') confirmClearAll();
    else confirmDelete();
  });
  $('#confirmNo').addEventListener('click', function () { closeModal('confirmModal'); state.deleteId = null; });

  // Backup
  $('#backupBtn').addEventListener('click', function () { openModal('backupModal'); updateStorageInfo(); });
  $('#exportBtn').addEventListener('click', exportBackup);
  $('#importInput').addEventListener('change', function () { importBackup(this.files[0]); });
  $('#clearAllBtn').addEventListener('click', function () { closeModal('backupModal'); askClearAll(); });

  // Theme
  $('#themeToggle').addEventListener('click', toggleTheme);

  // Admin mode
  $('#adminBtn').addEventListener('click', askAdminToken);

  // Close buttons
  $$('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () { closeModal(btn.dataset.close); });
  });

  // Overlay click closes
  $$('.modal-overlay').forEach(function (ov) {
    ov.addEventListener('mousedown', function (e) {
      if (e.target === ov) closeModal(ov.id);
    });
  });

  // Escape closes topmost modal
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const open = $$('.modal-overlay:not(.hidden)');
      if (open.length) closeModal(open[open.length - 1].id);
    }
  });
}

function init() {
  initTheme();
  initSelects();
  bindEvents();
  renderCategoryTabs();
  applyAdminMode();
  initAdmin();
  loadFiles();
  // أي ملف يُضاف إلى المجلد يظهر تلقائياً على كل الأجهزة خلال ثوانٍ
  setInterval(function () {
    if (!document.hidden) loadFiles(true);
  }, 5000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) loadFiles(true);
  });
}

document.addEventListener('DOMContentLoaded', init);
