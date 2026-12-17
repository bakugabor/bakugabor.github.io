(() => {
  const categories = {
    'autopotahy': 'seats', 'tonovanie-autoskiel': 'tint', 'ppf-ochrana-laku': 'ppf',
    'dechrome-wrap': 'wrap', 'folie-na-budovy': 'building', 'folie-na-svetla': 'lights'
  };
  const page = location.pathname.split('/').pop().replace(/(?:-hu)?\.html$/, '');
  const category = categories[page];
  if (!category) return;
  const lang = document.documentElement.lang === 'hu' ? 'hu' : 'sk';
  const photos = window.AutoFoliePhotos;
  const showImage = (image, source, options) => {
    if (photos) photos.setImage(image, source, options);
    else image.src = source;
  };
  const oldGallery = category === 'seats' ? document.querySelector('.gallery') : null;
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value) el.textContent = value;
    return el;
  };
  fetch('/content/gallery.json', { cache: 'no-cache' })
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      const entries = data?.[category];
      if (!Array.isArray(entries)) return;
      if (!entries.length) { if (oldGallery) oldGallery.hidden = true; return; }
      const name = lang === 'hu' ? 'Galéria' : 'Galéria realizácií';
      const container = make('section', 'managed-gallery');
      const title = make('h2', '', name);
      if (oldGallery) title.hidden = true;
      const grid = make('div', 'managed-gallery-grid');
      const dialog = make('dialog', 'managed-gallery-dialog');
      dialog.setAttribute('aria-label', name);
      const full = make('img');
      const controls = make('div');
      const count = make('span');
      let index = 0;
      const show = next => {
        index = (next + entries.length) % entries.length;
        const entry = entries[index];
        showImage(full, entry.image, { sizes: '(max-width: 760px) 94vw, 1000px', variants: entry.variants });
        full.alt = entry[lang] || name;
        count.textContent = (index + 1) + ' / ' + entries.length;
      };
      function control(text, action) {
        const button = make('button', '', text);
        button.type = 'button';
        button.onclick = action;
        return button;
      }
      controls.append(control(lang === 'hu' ? 'Előző' : 'Predchádzajúca', () => show(index - 1)), count,
        control(lang === 'hu' ? 'Következő' : 'Nasledujúca', () => show(index + 1)),
        control(lang === 'hu' ? 'Bezárás' : 'Zavrieť', () => dialog.close()));
      dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') show(index - 1);
        if (event.key === 'ArrowRight') show(index + 1);
      });
      dialog.append(full, controls);
      let visible = 0;
      function appendImages() {
        for (const [i, entry] of entries.slice(visible, visible + 8).entries()) {
          const position = visible + i;
          const button = control('', () => { show(position); dialog.showModal(); });
          const image = make('img');
          image.loading = 'lazy';
          image.decoding = 'async';
          showImage(image, entry.image, { sizes: '(max-width: 480px) 47vw, (max-width: 760px) 32vw, 280px', maxWidth: 960, variants: entry.variants });
          image.alt = entry[lang] || name + ' ' + (position + 1);
          button.append(image);
          grid.append(button);
        }
        visible += 8;
        more.hidden = visible >= entries.length;
      }
      const more = control(lang === 'hu' ? 'További képek' : 'Ďalšie fotografie', appendImages);
      appendImages();
      container.append(title, grid, more, dialog);
      if (oldGallery) oldGallery.replaceWith(container);
      else (document.querySelector('.service-cta') || document.querySelector('main > :last-child'))?.before(container);
    })
    .catch(() => {});
})();
