(() => {
  document.querySelectorAll('a[href*="WrapMonkeyDS"]').forEach((link) => {
    link.href = link.href.includes('m.me/') ? 'https://m.me/AutoFolieDS' : 'https://www.facebook.com/AutoFolieDS';
  });
  const isHungarian = document.documentElement.lang === 'hu';
  const heroSlides = isHungarian
    ? [
        { src: 'media/mustang-matte.jpg', alt: 'Matt védőfóliás Ford Mustang az Autofólie DS-től', eyebrow: 'MATT VÉDŐFÓLIA · FORD MUSTANG', title: 'PPF FÓLIA', text: 'Ford Mustang matt védőfólia alkalmazása után. Az új felület karaktert ad az autónak, és közben védi a fényezést a mindennapi sérülésektől.' },
        { src: 'gallery-ppf-mustang.jpeg', alt: 'Ford Mustang PPF fólia alkalmazása után', eyebrow: 'PPF VÉDELEM · RÉSZLET', title: 'LÁTHATÓ VÉDELEM', text: 'A védőfólia megőrzi a fényezés értékét, miközben a Mustang egyedi, matt karakterét is kiemeli.' },
        { src: 'gallery-ppf-dodge.jpeg', alt: 'PPF fóliával védett Dodge', eyebrow: 'PPF FÓLIA · MEGVALÓSÍTÁS', title: 'VÉDETT FELÜLET', text: 'A gondosan felhelyezett fólia a mindennapi használatnál is segít megóvni az autó felületét.' }
      ]
    : [
        { src: 'media/mustang-matte.jpg', alt: 'Ford Mustang s matnou ochrannou fóliou od Autofólie DS', eyebrow: 'MATNÁ OCHRANNÁ FÓLIA · FORD MUSTANG', title: 'PPF FÓLIE', text: 'Ford Mustang po aplikácii matnej ochrannej fólie. Povrch mení charakter auta a zároveň chráni lak pred každodenným poškodením.' },
        { src: 'gallery-ppf-mustang.jpeg', alt: 'Ford Mustang po aplikácii PPF fólie', eyebrow: 'PPF OCHRANA · DETAIL', title: 'VIDITEĽNÁ OCHRANA', text: 'Ochranná fólia pomáha zachovať hodnotu laku a zároveň zvýrazní jedinečný matný charakter Mustangu.' },
        { src: 'gallery-ppf-dodge.jpeg', alt: 'Dodge chránený PPF fóliou', eyebrow: 'PPF FÓLIA · REALIZÁCIA', title: 'CHRÁNENÝ POVRCH', text: 'Precízne aplikovaná fólia pomáha chrániť povrch auta aj pri každodennom používaní.' }
      ];

  const galleryPhotos = [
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
  const heroImage = hero?.querySelector(':scope > img');
  const heroEyebrow = hero?.querySelector('.hero-copy > p');
  const heroTitle = hero?.querySelector('.hero-copy h1');
  const heroText = hero?.querySelector('.hero-copy > span');
  const heroCount = hero?.querySelector('.hero-count');
  let heroIndex = 0;

  const showHero = (nextIndex) => {
    heroIndex = (nextIndex + heroSlides.length) % heroSlides.length;
    const slide = heroSlides[heroIndex];
    if (heroImage) { heroImage.src = slide.src; heroImage.alt = slide.alt; }
    if (heroEyebrow) heroEyebrow.textContent = slide.eyebrow;
    if (heroTitle) heroTitle.textContent = slide.title;
    if (heroText) heroText.textContent = slide.text;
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
    const [src, alt] = galleryPhotos[galleryIndex];
    if (dialogImage) { dialogImage.src = src; dialogImage.alt = alt; }
    if (dialogCount) dialogCount.textContent = `${galleryIndex + 1} / ${galleryPhotos.length}`;
  };

  const openGallery = (index = 0) => {
    if (!dialog) return;
    showGalleryPhoto(index);
    if (!dialog.open) dialog.showModal();
  };

  document.querySelector('.gallery-open-all')?.addEventListener('click', () => openGallery(0));
  document.querySelectorAll('.gallery-item').forEach((item, index) => item.addEventListener('click', () => openGallery(index)));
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
