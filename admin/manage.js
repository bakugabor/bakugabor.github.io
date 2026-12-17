const repo = '/repos/bakugabor/bakugabor.github.io';
const worker = 'https://autofolieds-cms-auth.bakugabor.workers.dev';
const galleryPath = 'content/gallery.json';
const pricesPath = 'content/price-editor.json';
const extrasPath = 'content/homepage-extras.json';
const byId = id => document.getElementById(id);
const editor = byId('editor');
const status = byId('status');
const groups = {
  home: ['Úvodná stránka', 'index'], tint: ['Tónovanie autoskiel', 'tonovanie-autoskiel'],
  ppf: ['Ochranná PPF fólia', 'ppf-ochrana-laku'], wrap: ['Wrap a dechrome', 'dechrome-wrap'],
  seats: ['Autopoťahy', 'autopotahy'], building: ['Okenné fólie na budovy', 'folie-na-budovy'],
  lights: ['Fólie na svetlá', 'folie-na-svetla']
};
const pages = { ...groups, seatPrice: ['Cenník autopoťahov', 'autopotahy-cennik'], contact: ['Kontakt', 'kontakt'], privacy: ['Ochrana osobných údajov', 'ochrana-osobnych-udajov'], customer: ['Informácie pre zákazníkov · iba po slovensky', 'informacie-pre-zakaznikov'] };
const labels = {
  rows: 'Cenník', extras: 'Doplnky', vehicles: 'Veľkosti vozidiel', details: 'Dechrome', items: 'Balíky',
  category: 'Kategória', hp: 'HP PRO', ceramic: 'NT Ceramic', baby: 'BabyGuard',
  label: 'Kategória', title: 'Názov', price: 'Cena', front: 'Predné svetlá', rear: 'Zadné svetlá'
};
let token = sessionStorage.getItem('autofolieds_token_v2') || '';
let tab = 'gallery', galleryKey = 'home', pageKey = 'home', priceKey = 'tint', lang = 'sk';
let slideNumber = '1';
let busy = false, drawId = 0;
const files = new Map(), dirty = new Set(), pending = new Map();

function node(tag, text, attrs = {}) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  return el;
}

async function api(path, method = 'GET', body) {
  const response = await fetch('https://api.github.com' + path, {
    method, cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body)
  });
  if (response.ok) return response.json();
  const error = await response.json().catch(() => ({}));
  if (response.status === 401) throw Error('Platnosť prihlásenia vypršala. Obnovte stránku a prihláste sa znova.');
  if (response.status === 403 || response.status === 429) {
    if (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.get('retry-after') || /rate limit/i.test(error.message || '')) {
      throw Error('GitHub dočasne obmedzil ukladanie. Chvíľu počkajte a skúste znova.');
    }
    throw Error('GitHub zamietol prístup. Prihláste sa účtom s oprávnením upravovať web.');
  }
  if (response.status === 409 || response.status === 422) throw Error('GitHub zmenu neprijal. Medzitým mohlo prebehnúť iné uloženie.');
  throw Error('Chyba GitHubu (' + response.status + ').');
}

function decode(content) {
  return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g, '')), c => c.charCodeAt(0)));
}

async function readFile(path) {
  if (files.has(path)) return files.get(path);
  const result = await api(repo + '/contents/' + path + '?ref=main');
  const source = decode(result.content);
  const file = {
    sha: result.sha, source,
    data: path.endsWith('.json') ? JSON.parse(source) : new DOMParser().parseFromString(source, 'text/html')
  };
  if (!files.has(path)) files.set(path, file);
  return files.get(path);
}

function sync() {
  byId('save').disabled = busy || !dirty.size;
  byId('logout').disabled = busy;
  byId('changes').textContent = dirty.size ? 'Neuložené zmeny' : 'Žiadne neuložené zmeny.';
}

function changed(path) {
  dirty.add(path);
  status.textContent = '';
  sync();
}

function select(label, options, val, change) {
  const field = node('label', label);
  const input = node('select');
  for (const [key, title] of Object.entries(options)) input.add(node('option', title, { value: key }));
  input.value = val;
  input.onchange = () => { change(input.value); render(); };
  field.append(input);
  return field;
}

function button(text, fn, label = text) {
  const el = node('button', text, { type: 'button', 'aria-label': label });
  el.onclick = fn;
  return el;
}

async function prepareImage(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const widths = [480, 960].filter(size => size < width).concat(width);
    const id = crypto.randomUUID();
    const canvas = node('canvas');
    const files = [];
    for (const size of widths) {
      canvas.width = size;
      canvas.height = Math.max(1, Math.round(height * size / width));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
      if (!blob) throw Error(file.name);
      const extension = blob.type === 'image/webp' ? 'webp' : 'png';
      files.push({ path: '/uploads/' + id + '-' + size + '.' + extension, size, blob });
    }
    const src = files.at(-1).path;
    pending.set(src, { files, url: URL.createObjectURL(files[0].blob) });
    return { src, variants: [width, height, files.map(({ size, path }) => [size, path])] };
  } finally { URL.revokeObjectURL(url); }
}

function discardPending(image) {
  if (!pending.has(image)) return;
  URL.revokeObjectURL(pending.get(image).url);
  pending.delete(image);
}

function drawGallery(file) {
  const list = file.data[galleryKey] ||= [];
  const thumbnail = ({ image, variants }) => pending.get(image)?.url || window.AutoFoliePhotos?.preview(image, variants) || image;
  const filters = node('div', null, { class: 'filters' });
  filters.append(select('Galéria', Object.fromEntries(Object.entries(groups).map(([k, [title]]) => [k, title])), galleryKey, v => { galleryKey = v; }));
  const label = node('label', 'Vybrať fotografie', { class: 'upload' });
  const input = node('input', null, { type: 'file', multiple: '', accept: 'image/*', 'aria-label': 'Vybrať fotografie' });
  label.append(input);
  editor.append(node('h1', 'Galérie'), filters, node('p', 'Nové fotografie sa pridajú na začiatok. Poradie upravíte potiahnutím, tlačidlami Vyššie a Nižšie alebo zadaním čísla.'), label);
  input.onchange = async () => {
    const chosen = Array.from(input.files);
    if (!chosen.length) return;
    setBusy(true);
    const added = [], rejected = [];
    try {
      for (const [index, raw] of chosen.entries()) {
        status.textContent = 'Príprava fotografií (' + (index + 1) + '/' + chosen.length + ')';
        try {
          const { src, variants } = await prepareImage(raw);
          added.push({ image: src, variants });
        } catch { rejected.push(raw.name); }
      }
      if (added.length) { list.unshift(...added); changed(galleryPath); }
      if (rejected.length) status.textContent = 'Nepodarilo sa otvoriť: ' + rejected.join(', ') + '. Skúste formát JPG.';
    } finally { setBusy(false); render(); }
  };
  const grid = node('ol', null, { class: 'photos' });
  function move(from, to) {
    if (!Number.isInteger(to) || to < 0 || to >= list.length || from === to) return false;
    list.splice(to, 0, list.splice(from, 1)[0]);
    changed(galleryPath);
    render();
    return true;
  }
  let dragged = null;
  list.forEach((entry, i) => {
    const row = node('li', null, { draggable: 'true' });
    const image = node('img', null, { src: thumbnail(entry), alt: entry.sk || 'Fotografia ' + (i + 1), loading: 'lazy' });
    const controls = node('div', null, { class: 'actions' });
    const place = node('input', null, { type: 'number', min: '1', max: list.length, value: i + 1, 'aria-label': 'Pozícia fotografie ' + (i + 1) });
    place.onchange = () => { if (!move(i, Number(place.value) - 1)) place.value = i + 1; };
    place.onkeydown = event => { if (event.key === 'Enter') place.blur(); };
    const up = button('Vyššie', () => move(i, i - 1), (i + 1) + '. fotografia vyššie');
    const down = button('Nižšie', () => move(i, i + 1), (i + 1) + '. fotografia nižšie');
    up.disabled = i === 0;
    down.disabled = i === list.length - 1;
    controls.append(place, up, down, button('Odobrať', () => {
      list.splice(i, 1);
      discardPending(entry.image);
      changed(galleryPath);
      render();
    }, (i + 1) + '. fotografiu odobrať z galérie'));
    row.ondragstart = event => { dragged = i; event.dataTransfer.setData('text/plain', String(i)); };
    row.ondragend = () => { dragged = null; };
    row.ondragover = event => { if (dragged !== null) event.preventDefault(); };
    row.ondrop = event => { event.preventDefault(); if (dragged !== null) move(dragged, i); };
    const alternatives = node('div', null, { class: 'gallery-alternatives' });
    for (const [language, label] of [['sk', 'Alternatívny text (SK)'], ['hu', 'Alternatívny text (HU)']]) {
      appendField(alternatives, label, entry[language] || '', value => {
        entry[language] = value;
        if (language === 'sk') image.alt = value;
        changed(galleryPath);
      });
    }
    const details = node('div', null, { class: 'gallery-photo-details' });
    details.append(controls, alternatives);
    row.append(image, details);
    grid.append(row);
  });
  editor.append(list.length ? grid : node('p', 'Galéria je zatiaľ prázdna.'));
}

const localizedPath = (base, language = lang) => base + (language === 'hu' ? '-hu' : '') + '.html';
const pagePath = () => localizedPath(pages[pageKey][1], pageKey === 'customer' ? 'sk' : lang);
const priceSelectors = [
  '.price-table-wrap tbody th', '.price-table-wrap tbody td', '.extras-grid article span', '.extras-grid article b',
  '.ppf-package .package-label', '.ppf-package h3', '.ppf-package .package-price',
  '.wrap-price-grid article span', '.wrap-price-grid article strong',
  '.dechrome-price span', '.dechrome-price h3', '.dechrome-price strong',
  '.dechrome-extras article span', '.dechrome-extras article h3', '.dechrome-extras article strong',
  '.lights-price-card span', '.lights-price-card h3', '.lights-price-card dd',
  '.building-price-grid article span', '.building-price-grid article h3', '.building-price-grid article strong'
].join(',');

function appendField(parent, label, value, update) {
  const field = node('label', label);
  const input = node('textarea', null, { rows: value.length > 95 ? '3' : '1' });
  input.value = value;
  input.oninput = () => update(input.value);
  field.append(input);
  parent.append(field);
}

function drawText(file, path) {
  const fields = node('div', null, { class: 'text-sections' });
  const sections = new Map();
  const comparisons = new Map();
  const originals = file.textOriginals ??= new WeakMap();
  const readable = element => {
    const copy = element.cloneNode(true);
    for (const br of copy.querySelectorAll('br')) br.replaceWith(' ');
    return copy.textContent.trim().replace(/\s+/g, ' ');
  };
  const sectionName = element => {
    if (element.matches('header, .topbar')) return 'Hlavička a menu';
    if (element.matches('footer, .footer')) return 'Pätička';
    if (element.matches('.location-strip')) return 'Adresa';
    const heading = element.querySelector('h1, h2, h3');
    return heading ? readable(heading) : 'Obsah stránky';
  };
  function group(key, label) {
    if (sections.has(key)) return sections.get(key);
    const details = node('details', null, { class: 'text-section' });
    const summary = node('summary', label);
    const body = node('div', null, { class: 'fields' });
    details.append(summary, body);
    fields.append(details);
    const section = { details, summary, body, rows: [] };
    sections.set(key, section);
    return section;
  }
  function field(section, label, value, context, read, write) {
    if (!originals.has(context)) originals.set(context, read());
    const row = node('div', null, { class: 'text-entry' });
    const comparison = node('div', null, { class: 'text-comparison' });
    const before = node('div');
    const after = node('div');
    before.append(node('strong', 'Pôvodne'), node('p', originals.get(context)));
    const draft = node('p', read());
    after.append(node('strong', 'Po úprave'), draft);
    comparison.append(before, after);
    if (!comparisons.has(context)) comparisons.set(context, []);
    comparisons.get(context).push(draft);
    appendField(row, label, value, v => {
      write(v);
      for (const preview of comparisons.get(context)) preview.textContent = read();
      changed(path);
    });
    row.append(comparison);
    section.rows.push(row);
    section.body.append(row);
  }
  const search = node('input', null, { type: 'search', placeholder: 'Hľadať v aktuálnom texte', 'aria-label': 'Hľadať v texte' });
  search.oninput = () => {
    const query = search.value.trim().toLocaleLowerCase();
    for (const { details, summary, rows } of sections.values()) {
      const sectionMatches = summary.textContent.toLocaleLowerCase().includes(query);
      for (const row of rows) {
        row.hidden = !sectionMatches && ![row.textContent, row.querySelector('textarea').value].some(value => value.toLocaleLowerCase().includes(query));
      }
      details.hidden = rows.every(row => row.hidden);
      if (query && !details.hidden) details.open = true;
    }
  };
  const filter = node('div', null, { class: 'filters' });
  filter.append(search);
  editor.append(node('p', 'Otvorte časť stránky alebo vyhľadajte konkrétny text. Pri každej úprave uvidíte pôvodné znenie aj náhľad celého odseku. Ceny fólií nájdete na karte Ceny.'), filter, fields);
  const body = file.data.body;
  const settings = group(file.data.head, 'Titulok a popis pre vyhľadávače');
  field(settings, 'Titulok stránky', file.data.title, file.data.head, () => file.data.title, v => { file.data.title = v; });
  const description = file.data.querySelector('meta[name="description"]');
  if (description) field(settings, 'Popis pre vyhľadávače', description.content, description, () => description.content, v => { description.content = v; });
  const walk = file.data.createTreeWalker(body, NodeFilter.SHOW_TEXT, {
    acceptNode(text) {
      const el = text.parentElement;
      if (!/[\p{L}\p{N}€]/u.test(text.data) || el.closest('script, style, noscript, template, svg, dialog, [hidden], .hero-count, ' + priceSelectors)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const elements = [];
  while (walk.nextNode()) elements.push(walk.currentNode);
  elements.forEach(t => {
    const whitespaceBefore = t.data.match(/^\s*/)[0], whitespaceAfter = t.data.match(/\s*$/)[0];
    const el = t.parentElement;
    const section = el.closest('section, header, footer, main, .topbar, .footer') || body;
    const context = el.closest('h1,h2,h3,h4,p,li,a,button,dd,dt,th,td') || el;
    let label = 'Text';
    if (context.matches('h1,h2,h3,h4')) label = 'Nadpis';
    if (context.matches('a,button')) label = 'Text odkazu alebo tlačidla';
    field(group(section, sectionName(section)), label, t.data.trim(), context, () => readable(context), v => { t.data = whitespaceBefore + v + whitespaceAfter; });
  });
}

function languagePanel(language) {
  const fieldset = node('fieldset', null, { class: 'language-panel', lang: 'sk' });
  fieldset.append(node('legend', language === 'sk' ? 'Slovenčina' : 'Maďarčina'));
  return fieldset;
}

function drawHero(file, path, language, panel) {
  const isFirst = slideNumber === '1';
  const hero = isFirst ? file.data.querySelector('.hero') : null;
  const image = hero?.querySelector(':scope > picture > img, :scope > img');
  const slide = isFirst ? null : file.data.slides[language][Number(slideNumber) - 2];
  const src = isFirst ? image.dataset.originalSrc || image.getAttribute('src') : slide.src;
  const localSrc = src.startsWith('/') ? src : '/' + src;
  const variants = isFirst ? JSON.parse(image.dataset.imageVariants || 'null') : slide.variants;
  const preview = node('img', null, { class: 'hero-preview', src: pending.get(localSrc)?.url || window.AutoFoliePhotos?.preview(localSrc, variants) || localSrc, alt: '' });
  const upload = node('label', 'Vymeniť obrázok', { class: 'upload' });
  const input = node('input', null, { type: 'file', accept: 'image/*', 'aria-label': 'Vymeniť obrázok snímky' });
  upload.append(input);
  input.onchange = async () => {
    if (!input.files[0]) return;
    setBusy(true);
    try {
      const { src: newSrc, variants: newVariants } = await prepareImage(input.files[0]);
      if (isFirst) {
        image.parentElement.querySelector('source')?.remove();
        image.removeAttribute('data-original-src');
        image.dataset.imageVariants = JSON.stringify(newVariants);
        window.AutoFoliePhotos.setImage(image, newSrc, { variants: newVariants });
      } else {
        slide.src = newSrc;
        slide.variants = newVariants;
      }
      discardPending(localSrc);
      changed(path);
    } catch { status.textContent = 'Tento obrázok sa nepodarilo otvoriť. Skúste formát JPG.'; }
    finally { setBusy(false); render(); }
  };
  const fields = node('div', null, { class: 'fields' });
  for (const [key, title, selector] of [
    ['eyebrow', 'Riadok nad nadpisom', '.hero-copy > p'],
    ['title', 'Nadpis snímky', '.hero-copy .slide-title'],
    ['text', 'Opis', '.hero-copy > span'],
    ['alt', 'Alternatívny text obrázka', ':scope > picture > img, :scope > img'],
    ['info', 'Tlačidlo s informáciami', '.hero-copy a:first-child'],
    ['offer', 'Tlačidlo s ponukou', '.hero-copy a:nth-child(2)'],
    ['note', 'Spodný riadok', '.hero-copy small']
  ]) {
    const slideHero = hero || files.get(localizedPath('index', language)).data.querySelector('.hero');
    const el = slideHero.querySelector(selector) || (key === 'title' ? slideHero.querySelector('.hero-copy h1') : null);
    const value = isFirst ? (key === 'alt' ? el.alt : el.textContent) : (slide[key] ?? el.textContent);
    appendField(fields, title, value, v => {
      if (!isFirst) slide[key] = v;
      else if (key === 'alt') el.alt = v;
      else el.textContent = v;
      changed(path);
    });
  }
  panel.append(preview, upload, fields);
}

function drawPromotion(file) {
  const promo = file.data.promotion;
  const toggle = node('input', null, { type: 'checkbox' });
  toggle.checked = promo.enabled;
  toggle.onchange = () => { promo.enabled = toggle.checked; changed(extrasPath); };
  const label = node('label', ' Zapnúť akciové okno');
  label.prepend(toggle);
  const pair = node('div', null, { class: 'language-pair' });
  for (const language of ['sk', 'hu']) {
    const panel = languagePanel(language);
    const fields = node('div', null, { class: 'fields' });
    for (const [key, title] of [['title', 'Nadpis akcie'], ['text', 'Text akcie'], ['button', 'Text tlačidla Kontakt (voliteľné)']]) {
      appendField(fields, title, promo[language][key], v => { promo[language][key] = v; changed(extrasPath); });
    }
    panel.append(fields);
    pair.append(panel);
  }
  editor.append(label, node('p', 'Akcia sa zobrazí po otvorení úvodnej stránky. Tlačidlo vedie na kontakt. Nadpis a text vyplňte pre každý jazyk, v ktorom má byť akcia viditeľná.'), pair);
}

function drawPrices(file) {
  const fields = node('div', null, { class: 'fields' });
  for (const [key, rows] of Object.entries(file.data[priceKey][lang])) {
    fields.append(node('h2', labels[key]));
    rows.forEach((row, i) => {
      fields.append(node('h3', row.title || row.category || row.label || (i + 1) + '. položka'));
      for (const [field, value] of Object.entries(row)) {
        appendField(fields, labels[field] || field, value, v => { row[field] = v; changed(pricesPath); });
      }
    });
  }
  editor.append(fields);
}

async function render() {
  const current = ++drawId;
  editor.replaceChildren();
  if (tab === 'hero' || tab === 'promo') {
    const filters = node('div', null, { class: 'filters' });
    if (tab === 'hero') filters.append(select('Snímka', { 1: 'Prvá snímka', 2: 'Druhá snímka', 3: 'Tretia snímka' }, slideNumber, v => { slideNumber = v; }));
    editor.append(node('h1', tab === 'hero' ? 'Úvodné snímky' : 'Akciové okno'), filters);
  } else if (tab !== 'gallery') {
    const isText = tab === 'text';
    const filters = node('div', null, { class: 'filters' });
    const options = Object.fromEntries(Object.entries(isText ? pages : groups)
      .filter(([k]) => isText || !['home', 'seats'].includes(k)).map(([k, [title]]) => [k, title]));
    filters.append(select(isText ? 'Stránka' : 'Služba', options, isText ? pageKey : priceKey, v => {
      if (isText) pageKey = v; else priceKey = v;
    }), select('Jazyk', { sk: 'Slovenčina', hu: 'Maďarčina' }, lang, v => { lang = v; }));
    editor.append(node('h1', isText ? 'Texty webu' : 'Ceny'), filters);
  }
  const path = {
    gallery: galleryPath, text: pagePath(), price: pricesPath, promo: extrasPath,
    hero: extrasPath
  }[tab];
  const loading = node('p', 'Načítava sa…');
  if (!files.has(path)) editor.append(loading);
  try {
    const [file] = await Promise.all([readFile(path), ...(tab === 'hero' ? ['sk', 'hu'].map(language => readFile(localizedPath('index', language))) : [])]);
    if (current !== drawId) return;
    loading.remove();
    if (tab === 'gallery') drawGallery(file);
    else if (tab === 'text') drawText(file, path);
    else if (tab === 'hero') {
      const pair = node('div', null, { class: 'language-pair' });
      for (const language of ['sk', 'hu']) {
        const slidePath = slideNumber === '1' ? localizedPath('index', language) : path;
        const panel = languagePanel(language);
        drawHero(files.get(slidePath), slidePath, language, panel);
        pair.append(panel);
      }
      editor.append(pair);
    }
    else if (tab === 'promo') drawPromotion(file);
    else drawPrices(file);
  } catch (error) {
    if (current !== drawId) return;
    loading.textContent = error.message;
    editor.append(button('Skúsiť znova', render));
  }
}

function setBusy(value) {
  busy = value;
  editor.inert = value;
  document.querySelector('#workspace nav').inert = value;
  sync();
}

const base64 = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

async function publish() {
  if (busy || !dirty.size) return;
  setBusy(true);
  status.textContent = 'Pripravuje sa uloženie…';
  try {
    const ref = await api(repo + '/git/ref/heads/main');
    const head = await api(repo + '/git/commits/' + ref.object.sha);
    const paths = [...dirty];
    const snapshots = await Promise.all(paths.map(path => api(repo + '/contents/' + path + '?ref=' + head.sha)));
    if (paths.some((path, i) => snapshots[i].sha !== files.get(path).sha)) throw Error('Súbor sa medzitým zmenil. Rozpracované úpravy zostali otvorené. Pred obnovením stránky si ich skopírujte.');
    const tree = paths.map(path => {
      const { data } = files.get(path);
      const content = path.endsWith('.json') ? JSON.stringify(data, null, 2) + '\n' : '<!doctype html>\n' + data.documentElement.outerHTML + '\n';
      return { path, mode: '100644', type: 'blob', content };
    });
    const uploads = [...pending.values()].flatMap(entry => entry.files);
    for (const [index, entry] of uploads.entries()) {
      status.textContent = 'Nahrávanie fotografií (' + (index + 1) + '/' + uploads.length + ')';
      if (!entry.sha) {
        const blob = await api(repo + '/git/blobs', 'POST', { content: await base64(entry.blob), encoding: 'base64' });
        entry.sha = blob.sha;
      }
      tree.push({ path: entry.path.slice(1), mode: '100644', type: 'blob', sha: entry.sha });
    }
    status.textContent = 'Ukladá sa na GitHub…';
    const next = await api(repo + '/git/trees', 'POST', { base_tree: head.tree.sha, tree });
    const commit = await api(repo + '/git/commits', 'POST', { tree: next.sha, parents: [head.sha], message: 'Aktualizácia obsahu webu' });
    await api(repo + '/git/refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
    for (const path of paths) files.delete(path);
    for (const entry of pending.values()) URL.revokeObjectURL(entry.url);
    pending.clear();
    dirty.clear();
    status.textContent = 'Uložené na GitHube. Zmeny sa na webe zobrazia po nasadení.';
    render();
  } catch (error) {
    status.textContent = error.message + ' Úpravy zostali na tejto stránke.';
  } finally { setBusy(false); }
}

async function enter() {
  byId('signin').disabled = true;
  status.textContent = 'Overuje sa prístup…';
  try {
    const result = await api(repo);
    if (!result.permissions?.push) throw Error('Tento účet GitHub nemá oprávnenie upravovať web.');
    sessionStorage.setItem('autofolieds_token_v2', token);
    byId('login').hidden = true;
    byId('workspace').hidden = byId('logout').hidden = false;
    status.textContent = '';
    render();
  } catch (error) {
    token = '';
    sessionStorage.removeItem('autofolieds_token_v2');
    status.textContent = error.message;
  } finally { byId('signin').disabled = false; }
}

let authWindow = null;
byId('signin').onclick = () => {
  authWindow = window.open(worker + '/auth', 'autofolieds-auth', 'popup,width=600,height=720');
  status.textContent = authWindow ? 'Dokončite prihlásenie v okne GitHubu.' : 'Povoľte vyskakovacie okno a skúste znova.';
};
window.addEventListener('message', event => {
  if (!authWindow || event.source !== authWindow || event.origin !== worker || typeof event.data !== 'string') return;
  if (event.data === 'authorizing:github') {
    authWindow.postMessage('authorizing:github', worker);
    return;
  }
  const prefix = 'authorization:github:success:';
  if (event.data.startsWith(prefix)) {
    try {
      token = JSON.parse(event.data.slice(prefix.length)).token;
      if (typeof token !== 'string' || !token) throw Error();
      authWindow.close();
      authWindow = null;
      enter();
    } catch { status.textContent = 'Prihlásenie sa nepodarilo dokončiť. Skúste znova.'; }
  } else if (event.data.startsWith('authorization:github:error:')) {
    status.textContent = 'Prihlásenie cez GitHub zlyhalo. Skúste znova.';
  }
});
document.querySelectorAll('[data-tab]').forEach(control => {
  control.onclick = () => {
    tab = control.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b === control)));
    render();
  };
});
byId('save').onclick = publish;
byId('logout').onclick = () => {
  if (dirty.size && !confirm('Odhlásiť sa bez uloženia?')) return;
  sessionStorage.removeItem('autofolieds_token_v2');
  localStorage.removeItem('autofolieds_admin_token');
  dirty.clear();
  location.reload();
};
window.addEventListener('beforeunload', event => { if (dirty.size || busy) event.preventDefault(); });
if (token) enter();
