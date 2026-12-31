(() => {
  const host = document.querySelector('#special-view');
  const layout = document.querySelector('#special-layout');
  const view = host.attachShadow({mode: 'open'});
  const scriptURL = document.currentScript.src;
  const assets = new URL('assets/', scriptURL);
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('style.css', scriptURL).href;
  const stylesheetReady = new Promise(resolve => {
    stylesheet.addEventListener('load', resolve, {once: true});
    stylesheet.addEventListener('error', resolve, {once: true});
  });
  view.append(stylesheet, layout.content.cloneNode(true));

  // Coordinates place the supplied cutouts on the desktop artboard and phone layout.
  const food = [
    { id: 'eclair-long', label: 'Эклер', home: [391, 186, 304, -49], mobile: [51, 57, 84, -49],
      plate: [768, 294, 304, 0], layer: 5 },
    { id: 'cream-bun', label: 'Булочка со сливками', home: [603, 134, 172, 0], mobile: [133, 38, 55, 0],
      plate: [718, 477, 172, 0], layer: 12 },
    { id: 'mandarin-4', label: 'Мандаринка сверху', home: [987, 145, 141, 0], mobile: [215, 34, 52, 0],
      plate: [707, 383, 141, 0], layer: 7 },
    { id: 'cinnamon-pair', label: 'Корица сверху', home: [1139, 180, 174, -18], mobile: [252, 92, 68, -18],
      plate: [936, 359, 174, 13], layer: 14 },
    { id: 'eclair-diagonal', label: 'Второй эклер', home: [1288, 314, 217, 0], mobile: [350, 63, 58, 0],
      plate: [1040, 372, 221, 0], layer: 5 },
    { id: 'mandarin-2', label: 'Мандаринка слева', home: [430, 422, 141, 0], mobile: [169, 91, 48, 0],
      plate: [603, 446, 143, 0], layer: 9 },
    { id: 'mandarin-1', label: 'Мандаринка сбоку', home: [458, 562, 132, 0], mobile: [111, 94, 39, 0],
      plate: [950, 388, 133, -16], layer: 10 },
    { id: 'mandarin-3', label: 'Мандаринка снизу', home: [568, 657, 142, 0], mobile: [95, 411, 54, 0],
      plate: [818, 352, 141, 164], layer: 8 },
    { id: 'mandarin-5', label: 'Мандаринка справа', home: [1253, 478, 137, 0], mobile: [335, 415, 50, 0],
      plate: [1023, 467, 136, 0], layer: 6 },
    { id: 'cinnamon-diagonal', label: 'Палочки корицы', home: [735, 704, 157, 0], mobile: [232, 473, 57, 0],
      plate: [751, 570, 157, 0], layer: 4 },
    { id: 'cinnamon-short', label: 'Короткая корица', home: [517, 779, 123, 0], mobile: [55, 475, 55, 0],
      plate: [624, 374, 123, 0], layer: 4 },
    { id: 'cinnamon-pair', label: 'Корица справа', home: [1202, 764, 162, 0], mobile: [327, 475, 65, 0],
      plate: [1077, 483, 163, 0], layer: 4 },
    { id: 'poppy-roll', label: 'Булочка с маком', home: [1278, 625, 233, 0], mobile: [264, 420, 74, 0],
      plate: [890, 537, 233, 0], layer: 13 },
    { id: 'berry-tart', label: 'Корзиночка с ягодами', home: [1029, 701, 141, 0], mobile: [172, 431, 60, 0],
      plate: [852, 430, 141, 0], layer: 15 },
    { id: 'star-anise', label: 'Бадьян сверху', home: [1143, 100, 70, 0], mobile: [294, 32, 45, 0],
      plate: [924, 323, 70, 0], layer: 16 },
    { id: 'star-anise', label: 'Бадьян снизу', home: [402, 706, 75, 22], mobile: [31, 426, 43, 22],
      plate: [639, 525, 75, 22], layer: 16 },
  ];

  const plate = view.querySelector('.plate');
  const paper = view.querySelector('.paper');
  const tray = view.querySelector('#treats');
  const hint = view.querySelector('#hint');
  const sound = view.querySelector('.sound');
  const activePreview = view.querySelector('.plate-preview');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const placed = new Set();
  const placementSounds = Object.fromEntries(['pastry', 'mandarin', 'spice'].map(kind => {
    const clip = new Audio(new URL(`place-${kind}.wav`, assets).href);
    clip.preload = 'auto';
    return [kind, clip];
  }));
  let activeDrag;
  let lastDropTimer;
  let playingPlacementSound;

  const startText = 'Собери тарелочку вкусняшек';
  const halfwayText = 'Мандаринки и корицу не выбрасывать!';
  const finalText = 'Загляни в холодильник';
  const mobileBoard = {width: 390, height: 500};
  const mobilePlateWidth = 286;
  const mobilePlateCenterY = 134 + mobilePlateWidth * 904 / (2 * 1332);
  const mobilePlateScale = mobilePlateWidth / 667;

  function coordinates(button, prefix, [x, y, width, rotation], sceneWidth, sceneHeight) {
    button.style.setProperty(`--${prefix}-x`, `${x / sceneWidth * 100}%`);
    button.style.setProperty(`--${prefix}-y`, `${y / sceneHeight * 100}%`);
    button.style.setProperty(`--${prefix}-width`, `${width / sceneWidth * 100}%`);
    button.style.setProperty(`--${prefix}-angle`, `${rotation}deg`);
  }

  for (const [index, item] of food.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'treat';
    button.setAttribute('aria-label', `${item.label} · положить на тарелку`);
    button.style.setProperty('--loose-layer', 22 + index);
    button.style.setProperty('--plate-layer', item.layer);
    coordinates(button, 'home', item.home, 1440, 900);
    coordinates(button, 'plate', item.plate, 1440, 900);
    coordinates(button, 'mobile', item.mobile, mobileBoard.width, mobileBoard.height);
    const [x, y, width, rotation] = item.plate;
    coordinates(button, 'mobile-plate', [
      mobileBoard.width / 2 + (x - 836.5) * mobilePlateScale, mobilePlateCenterY + (y - 431.5) * mobilePlateScale,
      width * mobilePlateScale, rotation,
    ], mobileBoard.width, mobileBoard.height);

    const image = new Image();
    image.fetchPriority = 'low';
    image.src = new URL(`${item.id}.webp`, assets).href;
    image.alt = '';
    image.draggable = false;
    button.append(image);
    item.button = button;
    item.image = image;
    tray.append(button);

    button.addEventListener('pointerdown', event => beginDrag(event, item));
    button.addEventListener('pointermove', moveDrag);
    button.addEventListener('pointerup', endDrag);
    button.addEventListener('pointercancel', cancelDrag);
    button.addEventListener('lostpointercapture', cancelDrag);
    button.addEventListener('click', event => {
      if (event.detail === 0) place(item, true);
    });
  }

  function beginDrag(event, item) {
    if (activeDrag || placed.has(item) || !event.isPrimary || event.button !== 0) return;
    activeDrag = { item, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    item.button.setPointerCapture(event.pointerId);
    item.button.classList.add('is-dragging');
  }

  function moveDrag(event) {
    if (activeDrag?.id !== event.pointerId) return;
    const dx = event.clientX - activeDrag.x;
    const dy = event.clientY - activeDrag.y;
    if (Math.hypot(dx, dy) >= 5) activeDrag.moved = true;
    activeDrag.item.button.style.setProperty('--dx', `${dx}px`);
    activeDrag.item.button.style.setProperty('--dy', `${dy}px`);
  }

  function pointOnPlate(x, y) {
    const rect = plate.getBoundingClientRect();
    const dx = (x - rect.left - rect.width / 2) / (rect.width / 2);
    const dy = (y - rect.top - rect.height / 2) / (rect.height / 2);
    return dx * dx + dy * dy <= 1;
  }

  function releaseDrag() {
    const { item } = activeDrag;
    activeDrag = undefined;
    item.button.classList.remove('is-dragging');
    item.button.style.removeProperty('--dx');
    item.button.style.removeProperty('--dy');
    return item;
  }

  function endDrag(event) {
    if (activeDrag?.id !== event.pointerId) return;
    const { moved } = activeDrag;
    const item = releaseDrag();
    if (!moved || pointOnPlate(event.clientX, event.clientY)) place(item, false);
  }

  function cancelDrag(event) {
    if (activeDrag?.id === event.pointerId) releaseDrag();
  }

  function playPlacement(item) {
    if (sound.getAttribute('aria-pressed') !== 'true') return;
    let clip = placementSounds.pastry;
    if (item.id.startsWith('mandarin-')) clip = placementSounds.mandarin;
    if (item.id.startsWith('cinnamon-') || item.id === 'star-anise') clip = placementSounds.spice;
    playingPlacementSound?.pause();
    playingPlacementSound = clip;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  }

  function place(item, keyboard) {
    if (placed.has(item)) return;
    placed.add(item);
    item.button.classList.add('is-placed');
    item.button.tabIndex = -1;
    item.button.setAttribute('aria-disabled', 'true');
    playPlacement(item);
    if (placed.size === 2) hint.textContent = halfwayText;
    if (placed.size === food.length) {
      lastDropTimer = setTimeout(() => {
        hint.textContent = finalText;
        activePreview.setAttribute('aria-label', 'Собрать тарелочку заново');
      }, motion.matches ? 0 : 490);
    }
    if (keyboard) (food.find(piece => !placed.has(piece))?.button || activePreview).focus({preventScroll: true});
  }

  sound.addEventListener('click', () => {
    const enabled = sound.getAttribute('aria-pressed') !== 'true';
    sound.setAttribute('aria-pressed', String(enabled));
    sound.setAttribute('aria-label', enabled ? 'Звук включён' : 'Звук выключен');
    if (!enabled) playingPlacementSound?.pause();
  });

  activePreview.addEventListener('click', () => {
    if (placed.size === food.length) {
      clearTimeout(lastDropTimer);
      placed.clear();
      for (const {button} of food) {
        button.classList.remove('is-placed');
        button.removeAttribute('tabindex');
        button.removeAttribute('aria-disabled');
      }
      hint.textContent = startText;
      activePreview.setAttribute('aria-label', 'К тарелочке');
    }
    food.find(item => !placed.has(item))?.button.focus({preventScroll: true});
  });

  for (const button of view.querySelectorAll('[data-site-section]')) {
    button.addEventListener('click', () => {
      host.dispatchEvent(new CustomEvent('special-navigate', {detail: button.dataset.siteSection}));
    });
  }

  host.addEventListener('special-close', () => {
    if (activeDrag) releaseDrag();
    playingPlacementSound?.pause();
  });

  function drawCentered(context, image, [x, y, width, rotation]) {
    const height = width * image.naturalHeight / image.naturalWidth;
    context.save();
    context.translate(x, y);
    context.rotate(rotation * Math.PI / 180);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.restore();
  }

  const download = view.querySelector('#download');
  const downloadStatus = view.querySelector('#download-status');
  download.addEventListener('click', async () => {
    const collected = [...placed].sort((a, b) => a.layer - b.layer || food.indexOf(a) - food.indexOf(b));
    download.disabled = true;
    try {
      await Promise.all([paper, plate, ...collected.map(item => item.image)].map(image => image.decode()));
      const canvas = document.createElement('canvas');
      const paperX = 444;
      const paperY = 145;
      const paperWidth = 782;
      const paperHeight = paperWidth * paper.naturalHeight / paper.naturalWidth;
      const exportScale = 2;
      canvas.width = paperWidth * exportScale;
      canvas.height = Math.ceil(paperHeight * exportScale);
      const context = canvas.getContext('2d');
      context.scale(exportScale, exportScale);
      context.translate(-paperX, -paperY);
      context.drawImage(paper, paperX, paperY, paperWidth, paperHeight);
      context.drawImage(plate, 503, 205, 667, 667 * plate.naturalHeight / plate.naturalWidth);
      collected.forEach(item => drawCentered(context, item.image, item.plate));
      const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!image) throw new Error('PNG export failed');
      const url = URL.createObjectURL(image);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'special-for-you.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      downloadStatus.textContent = 'Тарелочка сохранена как PNG.';
    } catch {
      downloadStatus.textContent = 'Не удалось сохранить картинку. Попробуй скачать ещё раз.';
    } finally {
      download.disabled = false;
    }
  });

  Promise.allSettled([
    stylesheetReady,
    document.fonts.load('36px Chickpeas', 'Special Собери тарелочку вкусняшек'),
    ...Array.from(view.querySelectorAll('img'), image => image.decode()),
  ]).then(() => host.dispatchEvent(new Event('special-ready')));
})();
