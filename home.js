(() => {
  document.querySelectorAll('a[href*="WrapMonkeyDS"]').forEach((link) => {
    link.href = link.href.includes('m.me/') ? 'https://m.me/AutoFolieDS' : 'https://www.facebook.com/AutoFolieDS';
  });
  const photos = window.AutoFoliePhotos;
  const showImage = (image, source, options) => {
    if (photos) photos.setImage(image, source, options);
    else image.src = source;
  };
  const isHungarian = document.documentElement.lang === 'hu';
  const heroSlides = isHungarian
    ? [
        { src: 'media/mustang-matte.jpg', alt: 'Matt védőfóliás Ford Mustang az Autofólie DS-től', eyebrow: 'MATT VÉDŐFÓLIA · FORD MUSTANG', title: 'PPF FÓLIA', text: 'Ford Mustang matt védőfólia alkalmazása után. Az új felület karaktert ad az autónak, és közben védi a fényezést a mindennapi sérülésektől.' },
        { src: 'media/hero-volvo.jpeg', alt: 'Fehér Volvo szemből az Autofólie DS-nél', eyebrow: 'PPF FÉNYEZÉSVÉDELEM', title: 'ÁTLÁTSZÓ VÉDŐFÓLIA', text: 'A PPF fólia segít óvni a fényezést a kavicsfelverődésektől és az apró karcoktól, miközben megőrzi az autó eredeti megjelenését.' },
        { src: 'media/hero-bmw.jpeg', alt: 'Sötétkék BMW elölről, háromnegyedes nézetben', eyebrow: 'PPF FÓLIA · MEGVALÓSÍTÁS', title: 'VÉDETT FELÜLET', text: 'A gondosan felhelyezett fólia a mindennapi használatnál is segít megóvni az autó felületét.' }
      ]
    : [
        { src: 'media/mustang-matte.jpg', alt: 'Ford Mustang s matnou ochrannou fóliou od Autofólie DS', eyebrow: 'MATNÁ OCHRANNÁ FÓLIA · FORD MUSTANG', title: 'PPF FÓLIE', text: 'Ford Mustang po aplikácii matnej ochrannej fólie. Povrch mení charakter auta a zároveň chráni lak pred každodenným poškodením.' },
        { src: 'media/hero-volvo.jpeg', alt: 'Biele Volvo spredu v Autofólie DS', eyebrow: 'PPF OCHRANA LAKU', title: 'ČÍRA OCHRANNÁ FÓLIA', text: 'PPF fólia pomáha chrániť lak pred odletujúcimi kamienkami a drobnými škrabancami a zachováva pôvodný vzhľad vozidla.' },
        { src: 'media/hero-bmw.jpeg', alt: 'Tmavomodré BMW spredu a zboku', eyebrow: 'PPF FÓLIA · REALIZÁCIA', title: 'CHRÁNENÝ POVRCH', text: 'Precízne aplikovaná fólia pomáha chrániť povrch auta aj pri každodennom používaní.' }
      ];

  let galleryPhotos = [
    ['gallery-tint-01-skoda-white.jpeg', isHungarian ? 'Sötétített ablakos Škoda' : 'Škoda s tónovanými sklami'],
    ['gallery-wrap-05-bmw-roof-detail.jpeg', isHungarian ? 'BMW wrap fólia részlet' : 'Detail wrap fólie BMW'],
    ['gallery-ppf-dodge.jpeg', isHungarian ? 'Dodge PPF fólia védelemmel' : 'Dodge s ochranou PPF fóliou'],
    ['gallery-lights-07-hyundai.jpeg', isHungarian ? 'Lámpafóliázott Hyundai' : 'Hyundai s fóliou na svetlách'],
    ['gallery-tint-camaro-side.jpeg', isHungarian ? 'Sötétített Camaro oldalnézetből' : 'Tónovaný Camaro z boku'],
    ['gallery-tint-skoda-side.jpeg', isHungarian ? 'Sötétített Škoda oldalnézetből' : 'Tónovaná Škoda z boku'],
    ['gallery-ppf-mustang.jpeg', isHungarian ? 'Ford Mustang PPF fóliával' : 'Ford Mustang s PPF fóliou'],
    ['gallery-wrap-07-bmw-full.jpeg', isHungarian ? 'BMW wrap fóliázás' : 'BMW s wrap fóliou'],
    ['gallery-building-01-house-windows.jpeg', isHungarian ? 'Épületablak-fólia' : 'Okenná fólia na budove'],
    ['gallery-lights-03-land-rover-rear.jpeg', isHungarian ? 'Lámpafóliázott Land Rover' : 'Land Rover s fóliou na zadných svetlách'],
    ['gallery-tint-mustang-window.jpeg', isHungarian ? 'Sötétített Mustang ablak' : 'Tónované okno Mustangu'],
    ['gallery-wrap-10-side-trim.jpeg', isHungarian ? 'Dechrome részlet' : 'Detail dechrome úpravy']
  ];

  const hero = document.querySelector('.hero');
  const heroImage = hero?.querySelector(':scope > picture > img, :scope > img');
  const heroMobileSource = hero?.querySelector(':scope > picture > source');
  const mobileSrcset = heroMobileSource?.getAttribute('srcset');
  const heroEyebrow = hero?.querySelector('.hero-copy > p');
  const heroTitle = hero?.querySelector('.hero-copy .slide-title') || hero?.querySelector('.hero-copy h1');
  const heroText = hero?.querySelector('.hero-copy > span');
  const heroCount = hero?.querySelector('.hero-count');
  const heroInfo = hero?.querySelector('.hero-copy a:first-child');
  const heroOffer = hero?.querySelector('.hero-copy a:nth-child(2)');
  const heroNote = hero?.querySelector('.hero-copy small');
  if (heroImage && heroEyebrow && heroTitle && heroText) {
    heroSlides[0] = {
      src: heroImage.dataset.originalSrc || heroImage.getAttribute('src'), alt: heroImage.alt,
      variants: JSON.parse(heroImage.dataset.imageVariants || 'null'),
      eyebrow: heroEyebrow.textContent, title: heroTitle.textContent, text: heroText.textContent,
      info: heroInfo?.textContent, offer: heroOffer?.textContent, note: heroNote?.textContent
    };
  }
  let heroIndex = 0;

  const showHero = (nextIndex) => {
    heroIndex = (nextIndex + heroSlides.length) % heroSlides.length;
    const slide = heroSlides[heroIndex];
    if (heroMobileSource && mobileSrcset) {
      if (heroIndex === 0) heroMobileSource.setAttribute('srcset', mobileSrcset);
      else heroMobileSource.removeAttribute('srcset');
    }
    if (heroImage) {
      showImage(heroImage, slide.src, { sizes: '100vw', variants: slide.variants });
      heroImage.alt = slide.alt;
    }
    if (heroEyebrow) heroEyebrow.textContent = slide.eyebrow;
    if (heroTitle) heroTitle.textContent = slide.title;
    if (heroText) heroText.textContent = slide.text;
    for (const [element, key] of [[heroInfo, 'info'], [heroOffer, 'offer'], [heroNote, 'note']]) {
      if (element && (slide[key] ?? heroSlides[0][key]) !== undefined) element.textContent = slide[key] ?? heroSlides[0][key];
    }
    if (heroCount) heroCount.textContent = `${String(heroIndex + 1).padStart(2, '0')} / ${String(heroSlides.length).padStart(2, '0')}`;
  };

  hero?.querySelector('.hero-prev')?.addEventListener('click', () => showHero(heroIndex - 1));
  hero?.querySelector('.hero-next')?.addEventListener('click', () => showHero(heroIndex + 1));

  const dialog = document.querySelector('.home-lightbox');
  const dialogImage = dialog?.querySelector('img');
  const dialogCount = dialog?.querySelector('.lightbox-count');
  let galleryIndex = 0;

  const showGalleryPhoto = (nextIndex) => {
    galleryIndex = (nextIndex + galleryPhotos.length) % galleryPhotos.length;
    const [src, alt, variants] = galleryPhotos[galleryIndex];
    if (dialogImage) {
      showImage(dialogImage, src, { sizes: '(max-width: 760px) 100vw, 1080px', variants });
      dialogImage.alt = alt;
    }
    if (dialogCount) dialogCount.textContent = `${galleryIndex + 1} / ${galleryPhotos.length}`;
  };

  const openGallery = (index = 0) => {
    if (!dialog || !galleryPhotos.length) return;
    showGalleryPhoto(index);
    if (!dialog.open) dialog.showModal();
  };

  document.querySelector('.gallery-open-all')?.addEventListener('click', () => openGallery(0));
  const thumbnails = [...document.querySelectorAll('.gallery-item')];
  thumbnails.forEach((item, index) => item.addEventListener('click', () => openGallery(index)));
  const galleryLang = isHungarian ? 'hu' : 'sk';

  function showPromotion(promo) {
    const copy = promo?.[galleryLang];
    if (!promo?.enabled || !copy?.title?.trim() || !copy?.text?.trim() || dialog?.open) return;
    const modal = document.createElement('dialog');
    modal.className = 'home-promotion';
    modal.setAttribute('aria-labelledby', 'home-promotion-title');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = isHungarian ? 'Bezárás' : 'Zavrieť';
    close.addEventListener('click', () => modal.close());
    const title = document.createElement('h2');
    title.id = 'home-promotion-title';
    title.textContent = copy.title;
    const text = document.createElement('p');
    text.textContent = copy.text;
    const actions = document.createElement('div');
    actions.append(close);
    if (copy.button?.trim()) {
      const link = document.createElement('a');
      link.href = isHungarian ? '#kapcsolat' : '#kontakt';
      link.textContent = copy.button;
      link.addEventListener('click', () => modal.close());
      actions.append(link);
    }
    modal.append(title, text, actions);
    modal.addEventListener('close', () => modal.remove(), { once: true });
    document.body.append(modal);
    modal.showModal();
  }

  fetch('/content/homepage-extras.json', { cache: 'no-cache' })
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      if (data?.slides?.[galleryLang]?.length === 2) {
        heroSlides.splice(1, 2, ...data.slides[galleryLang]);
        if (heroIndex !== 0) showHero(heroIndex);
      }
      showPromotion(data?.promotion);
    })
    .catch(() => {});

  fetch('/content/gallery.json', { cache: 'no-cache' })
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      if (!Array.isArray(data?.home)) return;
      galleryPhotos = data.home.map(entry => [entry.image, entry[galleryLang] || (isHungarian ? 'Galériakép' : 'Fotografia z galérie'), entry.variants]);
      thumbnails.forEach((item, index) => {
        const photo = galleryPhotos[index];
        item.hidden = !photo;
        item.style.display = photo ? '' : 'none';
        if (!photo) return;
        const img = item.querySelector('img');
        const [source, alt, variants] = photo;
        img.alt = alt;
        const original = img.dataset.originalSrc || img.getAttribute('src');
        if (new URL(original, location.href).pathname !== new URL(source, location.href).pathname) {
          showImage(img, source, { sizes: '(max-width: 650px) 94vw, (max-width: 950px) 48vw, 430px', maxWidth: 1280, variants });
        }
      });
      const all = document.querySelector('.gallery-open-all');
      if (all) all.style.display = galleryPhotos.length ? '' : 'none';
      if (dialog?.open) {
        if (galleryPhotos.length) showGalleryPhoto(Math.min(galleryIndex, galleryPhotos.length - 1));
        else dialog.close();
      }
    })
    .catch(() => {});
  dialog?.querySelector('.lightbox-close')?.addEventListener('click', () => dialog.close());
  dialog?.querySelector('.lightbox-prev')?.addEventListener('click', () => showGalleryPhoto(galleryIndex - 1));
  dialog?.querySelector('.lightbox-next')?.addEventListener('click', () => showGalleryPhoto(galleryIndex + 1));
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  document.addEventListener('keydown', (event) => {
    if (!dialog?.open) return;
    if (event.key === 'ArrowLeft') showGalleryPhoto(galleryIndex - 1);
    if (event.key === 'ArrowRight') showGalleryPhoto(galleryIndex + 1);
  });
})();
