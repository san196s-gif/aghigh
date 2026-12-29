// Stage 1A landing & motion prototype — one deterministic timeline p in [0,1].
// No libraries. Every scene layer is rendered from the same state; no exit-only
// transitions or CSS animation timelines compete with scrub position.

const SCENES = [
  { id: 'hero', label: 'آغاز', title: 'آغاز' },
  { id: 'heritage', label: 'میراث', title: 'میراث و شمار' },
  { id: 'collections', label: 'کالکشن', title: 'کالکشن‌ها' },
  { id: 'showcase', label: 'محصول', title: 'نمای ۳۶۰ درجه' },
  { id: 'craft', label: 'ساخت', title: 'از ایده تا درخشش' },
  { id: 'map', label: 'شعب', title: 'نقشه شعب' },
  { id: 'stories', label: 'روایت', title: 'روایت‌ها' },
  { id: 'hotspots', label: 'نشانه', title: 'نشانه‌های النگو' }
];
const S = SCENES.length;
const FADE = 0.055;
const JUMP_LOCAL = 0.38;
const HERO_CURTAIN_LOCAL = 0.8;

const PRODUCTS = [
  {
    name: 'النگوی فیوژن باریک',
    code: '۶۴۹',
    weight: '۶٫۲ گرم',
    price: '۱۲٬۸۰۰٬۰۰۰ تومان',
    desc: 'بافت ظریف و فرم پیوسته؛ یک روایت مدرن از النگوی یزدی. داده نمایشی برای بررسی چیدمان.',
    image: '/assets/media/Slim-Fusion-Bangle-aghighgold.webp',
    alt: 'النگوی فیوژن باریک — تصویر نمایشی'
  },
  {
    name: 'النگوی لیزری دستبندی',
    code: '۶۶۲',
    weight: '۵٫۸ گرم',
    price: '۱۴٬۵۰۰٬۰۰۰ تومان',
    desc: 'برش‌های لیزری و نقش‌های هندسی؛ نمونه‌ای برای سنجش کنتراست متن روی تصویر. داده نمایشی.',
    image: '/assets/media/Laser-cut-gold-bangle.webp',
    alt: 'النگوی لیزری دستبندی — تصویر نمایشی'
  },
  {
    name: 'النگوی بافت‌دار',
    code: '۶۴۶',
    weight: '۷٫۱ گرم',
    price: '۱۱٬۲۰۰٬۰۰۰ تومان',
    desc: 'بافت برجسته و فرم ارگانیک؛ نمایش چیدمان تصویر و اطلاعات محصول. داده نمایشی.',
    image: '/assets/media/Gold-Bangle.webp',
    alt: 'النگوی بافت‌دار — تصویر نمایشی'
  }
];

const HOTSPOTS = [
  {
    title: 'فیوژن',
    code: 'NS-۰۱',
    text: 'فرم پیوسته و باریک با بافت ظریف؛ مناسب چیدمان تک‌نفره یا در کنار النگوی ساده.'
  },
  {
    title: 'بافت‌دار',
    code: 'NS-۰۲',
    text: 'سطح برجسته و نقش‌های عمیق؛ مناسب ست‌کردن با النگوهای صاف و لیزری.'
  },
  {
    title: 'لیزری',
    code: 'NS-۰۳',
    text: 'برش‌های دقیق و نقش‌های هندسی؛ گزینه‌ای برای چیدمان چندلایه و درخشان.'
  }
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const faDigits = (value) => String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const faInt = (value) => faDigits(Math.round(value).toLocaleString('en-US')).replace(/,/g, '٬');
const faPercent = (p) => `${faDigits(Math.round(clamp01(p) * 100))}٪`;
const faDecimal = (value, digits = 2) => faDigits(Number(value).toFixed(digits).replace('.', '٫'));

const params = new URLSearchParams(window.location.search);
const hiddenParams = [params.get('inspector'), params.get('debug'), params.get('hud')];
const hideInspector = hiddenParams.some((v) => v === '0' || v === 'false' || v === 'off');
const initParam = Number(params.get('p'));
const initialP = Number.isFinite(initParam) ? clamp01(initParam) : 0;

const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  p: initialP,
  targetP: initialP,
  reduced: mq.matches,
  activeIndex: 0,
  inspector: !hideInspector,
  product: 0,
  story: 0,
  hotspot: 0,
  scrubbing: false,
  testing: false,
  tokens: 0
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const body = document.body;
const scenes = $$('.scene').sort((a, b) => Number(a.dataset.scene) - Number(b.dataset.scene));
const motionLayers = $$('[data-motion-layer]');
const pagePills = $$('.page-pills [data-page]');
const railButtons = $$('.rail-btn[data-jump]');
const navPrev = $('[data-nav="prev"]');
const navNext = $('[data-nav="next"]');

const heroPhoto = $('[data-hero-photo]');
const heroCaption = $('[data-hero-caption]');
const heroCurtain = $('[data-hero-curtain]');

const heritageHead = $('[data-heritage-head]');
const heritageNumeral = $('[data-heritage-numeral]');
const heritageCols = $$('[data-heritage-col]');

const collectionsHead = $('[data-collections-head]');
const collectionCards = $$('[data-collection-card]');

const showcasePlane = $('[data-showcase-plane]');
const showcaseProduct = $('[data-showcase-product]');
const showcaseImage = $('[data-showcase-image]');
const showcaseName = $('[data-showcase-name]');
const showcaseDesc = $('[data-showcase-desc]');
const showcaseCode = $('[data-showcase-code]');
const showcaseWeight = $('[data-showcase-weight]');
const showcasePrice = $('[data-showcase-price]');
const thumbs = $$('[data-thumb]');

const craftHead = $('[data-craft-head]');
const craftPanels = $$('[data-craft-panel]');
const craftHandoff = $('[data-craft-handoff]');

const mapHead = $('[data-map-head]');
const mapCanvas = $('[data-map-canvas]');
const mapList = $('[data-map-list]');
const branchCounters = $$('[data-branch-counter]');
const branchTotal = $('[data-branch-total]');

const storiesLayer = $('[data-stories-layer]');
const storyTrack = $('[data-story-track]');
const storyCards = $$('[data-story-card]');
const storyPrev = $('[data-story-prev]');
const storyNext = $('[data-story-next]');
const storyStatus = $('[data-story-status]');

const hotspotsHead = $('[data-hotspots-head]');
const hotspotButtons = $$('[data-hotspot]');
const hotspotTitle = $('[data-hotspot-title]');
const hotspotText = $('[data-hotspot-text]');
const hotspotCode = $('[data-hotspot-code]');
const hotspotDetail = $('[data-hotspot-detail]');

const progressLabel = $('[data-progress-label]');
const progressFill = $('[data-progress-fill]');
const scrubInput = $('[data-scrub]');
const scrubOutput = $('[data-scrub-output]');
const readout = $('[data-readout]');
const testStatus = $('[data-test-status]');
const testButtons = $$('[data-test]');
const inspectorToggle = $('[data-inspector-toggle]');
const toast = $('[data-toast]');

let rafId = 0;
let animResolve = null;

function setLayer(el, opacity, transform) {
  if (!el) return;
  if (opacity !== undefined) el.style.opacity = clamp01(opacity).toFixed(4);
  if (transform !== undefined) el.style.transform = transform;
}

function setTestStatus(text, stateName = 'idle') {
  if (!testStatus) return;
  testStatus.textContent = text;
  testStatus.dataset.state = stateName;
}

function activeIndexFor(p) {
  return Math.min(S - 1, Math.max(0, Math.floor(clamp01(p) * S)));
}

function jumpTarget(index) {
  if (index <= 0) return 0;
  return (index + JUMP_LOCAL) / S;
}

function nextTarget(p = state.p) {
  const g = clamp01(p) * S;
  const idx = Math.min(S - 1, Math.floor(g));
  const local = g - idx;
  if (idx === 0 && local < 0.6) return HERO_CURTAIN_LOCAL / S;
  if (idx >= S - 1) return 1;
  return (idx + 1 + JUMP_LOCAL) / S;
}

function prevTarget(p = state.p) {
  const g = clamp01(p) * S;
  const idx = Math.min(S - 1, Math.floor(g));
  if (idx <= 0) return 0;
  if (idx === 1) return HERO_CURTAIN_LOCAL / S;
  return (idx - 1 + JUMP_LOCAL) / S;
}

/* ---------- Deterministic scene choreography ---------- */

function renderHero(t, reduced) {
  if (reduced) {
    const raised = t >= 0.45;
    setLayer(heroPhoto, 1, 'none');
    setLayer(heroCaption, raised ? 0 : 1, 'none');
    if (heroCurtain) heroCurtain.style.transform = `translateY(${raised ? 0 : 106}%)`;
    return;
  }
  const rise = smooth(0.06, 0.8, t);
  setLayer(heroPhoto, 1, `scale(${(1 + 0.06 * t).toFixed(4)}) translateY(${(-10 * t).toFixed(2)}px)`);
  setLayer(heroCaption, 1 - smooth(0.25, 0.62, t), `translateY(${(-34 * t).toFixed(2)}px)`);
  if (heroCurtain) heroCurtain.style.transform = `translateY(${((1 - rise) * 106).toFixed(2)}%)`;
}

function renderHeritage(t, reduced) {
  const hp = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(heritageHead, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * -12).toFixed(2)}px)`);

  const nq = reduced ? 1 : easeOutCubic(clamp01(t / 0.28));
  setLayer(
    heritageNumeral,
    reduced ? 1 : 0.4 + 0.6 * nq,
    reduced ? 'none' : `translateY(${((1 - nq) * 24).toFixed(2)}px) scale(${(0.92 + 0.08 * nq).toFixed(4)})`
  );

  heritageCols.forEach((el, i) => {
    const d = i * 0.05;
    const q = reduced ? 1 : smooth(d, d + 0.24, t);
    setLayer(el, reduced ? 1 : 0.3 + 0.7 * q, reduced ? 'none' : `translateY(${((1 - q) * 26).toFixed(2)}px)`);
  });
}

function renderCollections(t, reduced) {
  const hp = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(collectionsHead, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * -10).toFixed(2)}px)`);

  collectionCards.forEach((el, i) => {
    const d = i * 0.045;
    const q = reduced ? 1 : easeOutCubic(clamp01((t - d) / 0.24));
    const parallax = reduced ? 0 : (t - 0.38) * 8 * (i % 2 ? -1 : 1);
    const y = reduced ? 0 : (1 - q) * 64 + parallax;
    setLayer(el, reduced ? 1 : 0.22 + 0.78 * q, reduced ? 'none' : `translateY(${y.toFixed(2)}px)`);

    el.querySelectorAll('.sparkle').forEach((sparkle, j) => {
      const sq = reduced ? 1 : smooth(d + 0.04, d + 0.28, t);
      sparkle.style.opacity = reduced ? '0.85' : (0.22 + 0.78 * sq).toFixed(3);
      sparkle.style.transform = reduced
        ? 'none'
        : `scale(${(0.78 + 0.36 * sq).toFixed(3)}) rotate(${(j ? 1 : -1) * 14 * sq}deg)`;
    });
  });
}

function renderShowcase(t, reduced) {
  const q = reduced ? 1 : smooth(0, 0.26, t);
  setLayer(
    showcasePlane,
    reduced ? 1 : 0.45 + 0.55 * q,
    reduced ? 'none' : `translateY(${((t - 0.38) * 10).toFixed(2)}px)`
  );
  const rotate = reduced ? 0 : lerp(-7, 9, smooth(0.08, 0.92, t));
  const scale = reduced ? 1 : lerp(0.94, 1.04, smooth(0, 0.45, t));
  if (showcaseProduct) {
    showcaseProduct.style.transform = `translate(-50%, -50%) rotate(${rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  }
}

function renderCraft(t, reduced) {
  const hp = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(craftHead, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * -10).toFixed(2)}px)`);
  craftPanels.forEach((el, i) => {
    const d = i * 0.05;
    const q = reduced ? 1 : smooth(d, d + 0.22, t);
    setLayer(el, reduced ? 1 : 0.26 + 0.74 * q, reduced ? 'none' : `translateY(${((1 - q) * 44).toFixed(2)}px)`);
  });
  if (craftHandoff) {
    const q = reduced ? 1 : smooth(0.62, 0.9, t);
    setLayer(craftHandoff, reduced ? 1 : q, reduced ? 'none' : `translateY(${((1 - q) * 14).toFixed(2)}px)`);
    craftHandoff.style.pointerEvents = 'none';
  }
}

function renderMap(t, reduced) {
  const hp = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(mapHead, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * -10).toFixed(2)}px)`);
  setLayer(mapCanvas, reduced ? 1 : 0.5 + 0.5 * hp, 'none');
  setLayer(mapList, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * 16).toFixed(2)}px)`);

  let total = 0;
  branchCounters.forEach((el, i) => {
    const target = Math.max(1, Number(el.dataset.target) || 1);
    const d = i * 0.045;
    const q = reduced ? 1 : smooth(d, d + 0.22, t);
    const value = Math.max(1, Math.round(target * q));
    total += value;
    el.textContent = faDigits(value);
    const item = el.closest('[data-branch-item]');
    const id = item?.dataset.branchItem;
    const node = id ? $(`[data-map-node="${id}"]`) : null;
    if (node) {
      node.style.opacity = (reduced ? 1 : 0.55 + 0.45 * q).toFixed(3);
      const ring = $('.map-node__ring', node);
      const glow = $('.map-node__glow', node);
      if (ring) ring.setAttribute('r', (10 + 5 * q).toFixed(2));
      if (glow) glow.style.opacity = (0.45 + 0.55 * q).toFixed(3);
    }
  });
  if (branchTotal) branchTotal.textContent = faDigits(Math.max(1, total));
}

function renderStories(t, reduced) {
  const q = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(storiesLayer, reduced ? 1 : 0.4 + 0.6 * q, reduced ? 'none' : `translateY(${((1 - q) * 14).toFixed(2)}px)`);
}

function renderHotspots(t, reduced) {
  const hp = reduced ? 1 : smooth(0, 0.2, t);
  setLayer(hotspotsHead, reduced ? 1 : 0.45 + 0.55 * hp, reduced ? 'none' : `translateY(${((1 - hp) * -10).toFixed(2)}px)`);

  hotspotButtons.forEach((el, i) => {
    const d = i * 0.055;
    const q = reduced ? 1 : smooth(d, d + 0.2, t);
    setLayer(
      el,
      reduced ? 1 : 0.35 + 0.65 * q,
      reduced ? 'translate(-50%, -50%)' : `translate(-50%, -50%) scale(${(0.9 + 0.1 * q).toFixed(3)})`
    );
  });

  const dq = reduced ? 1 : smooth(0, 0.22, t);
  setLayer(hotspotDetail, reduced ? 1 : 0.4 + 0.6 * dq, reduced ? 'none' : `translateY(${((1 - dq) * 18).toFixed(2)}px)`);
}

/* ---------- Single render pass ---------- */

function render(p) {
  const value = clamp01(p);
  state.p = value;
  const g = value * S;
  const activeIndex = activeIndexFor(value);
  state.activeIndex = activeIndex;
  const reduced = state.reduced;

  scenes.forEach((scene, i) => {
    let opacity;
    if (reduced) {
      opacity = i === activeIndex ? 1 : 0;
    } else {
      opacity = 1;
      if (i > 0) opacity *= smooth(i - FADE, i + FADE, g);
      if (i < S - 1) opacity *= 1 - smooth(i + 1 - FADE, i + 1 + FADE, g);
    }
    scene.style.opacity = opacity.toFixed(4);
    scene.style.zIndex = i === activeIndex ? '2' : (i === activeIndex - 1 ? '1' : '0');
    const interactive = i === activeIndex && opacity >= 0.85;
    scene.style.pointerEvents = interactive ? 'auto' : 'none';
    scene.inert = !interactive;
    scene.setAttribute('aria-hidden', interactive ? 'false' : 'true');
    scene.dataset.active = i === activeIndex ? 'true' : 'false';
  });

  const local = (i) => clamp01(g - i);
  renderHero(local(0), reduced);
  renderHeritage(local(1), reduced);
  renderCollections(local(2), reduced);
  renderShowcase(local(3), reduced);
  renderCraft(local(4), reduced);
  renderMap(local(5), reduced);
  renderStories(local(6), reduced);
  renderHotspots(local(7), reduced);

  // Pointer & interaction lock: any scene/layer with opacity < 0.85 or outside
  // the active scene gets pointer-events: none. Hotspots are gated to scene 7.
  const sceneOpacityOfActive = parseFloat(scenes[activeIndex]?.style.opacity || '0');
  const activeSceneInteractive = sceneOpacityOfActive >= 0.85;
  motionLayers.forEach((el) => {
    const scene = el.closest('.scene');
    const sceneId = Number(scene?.dataset.scene);
    const ownOpacity = parseFloat(window.getComputedStyle(el).opacity);
    const interactive = activeSceneInteractive && sceneId === activeIndex && ownOpacity >= 0.85;
    el.style.pointerEvents = interactive ? 'auto' : 'none';
  });

  const hotspotsEnabled = activeIndex === 7 && activeSceneInteractive;
  hotspotButtons.forEach((btn) => {
    const enabled = hotspotsEnabled && parseFloat(btn.style.opacity || '1') >= 0.85;
    btn.disabled = !enabled;
    btn.tabIndex = enabled ? 0 : -1;
    btn.dataset.gated = enabled ? 'active' : 'inactive';
    btn.style.pointerEvents = enabled ? 'auto' : 'none';
  });

  updateUi();
}

/* ---------- UI synchronization ---------- */

function getTelemetry() {
  const activeScene = scenes[state.activeIndex];
  const activeOpacity = parseFloat(activeScene?.style.opacity || '0');
  let maxBlur = 0;
  let blurLayers = 0;
  let lockedLayers = 0;
  let layerCount = 0;
  motionLayers.forEach((el) => {
    layerCount += 1;
    const cs = window.getComputedStyle(el);
    if (cs.pointerEvents === 'none') lockedLayers += 1;
    const match = /blur\(([\d.]+)px\)/.exec(cs.filter || '');
    if (match) {
      const b = parseFloat(match[1]);
      if (b > 0.01) {
        blurLayers += 1;
        maxBlur = Math.max(maxBlur, b);
      }
    }
  });
  return {
    p: Number(state.p.toFixed(4)),
    percent: Math.round(state.p * 1000) / 10,
    activeIndex: state.activeIndex,
    activeSceneId: SCENES[state.activeIndex].id,
    activeSceneLabel: SCENES[state.activeIndex].label,
    activeOpacity: Number(activeOpacity.toFixed(4)),
    maxBlur: Number(maxBlur.toFixed(2)),
    blurLayers,
    layerCount,
    lockedLayers,
    reducedMotion: state.reduced,
    inspectorVisible: state.inspector,
    productIndex: state.product,
    storyIndex: state.story,
    hotspotIndex: state.hotspot
  };
}

function getAudit() {
  const scene = scenes[state.activeIndex];
  const sceneOpacity = parseFloat(scene?.style.opacity || '0');
  const layers = motionLayers
    .filter((el) => el.closest('.scene') === scene)
    .map((el) => {
      const cs = window.getComputedStyle(el);
      return {
        name: el.className || el.tagName.toLowerCase(),
        opacity: Number(parseFloat(cs.opacity).toFixed(4)),
        transform: cs.transform,
        filter: cs.filter,
        pointerEvents: cs.pointerEvents
      };
    });
  const zeroOpacity = layers.filter((layer) => layer.opacity <= 0.0001);
  const lowOpacityWithPointer = layers.filter((layer) => layer.opacity < 0.85 && layer.pointerEvents !== 'none');

  const pointerViolations = [];
  scenes.forEach((s, i) => {
    const cs = window.getComputedStyle(s);
    const op = parseFloat(cs.opacity);
    if ((i !== state.activeIndex || op < 0.85) && cs.pointerEvents !== 'none') {
      pointerViolations.push(`scene-${i}:opacity=${op}:pointer=${cs.pointerEvents}`);
    }
  });
  motionLayers.forEach((el) => {
    const cs = window.getComputedStyle(el);
    const op = parseFloat(cs.opacity);
    if (op < 0.85 && cs.pointerEvents !== 'none') {
      pointerViolations.push(`${el.className}:opacity=${op}:pointer=${cs.pointerEvents}`);
    }
  });

  return {
    sceneIndex: state.activeIndex,
    sceneId: SCENES[state.activeIndex].id,
    sceneOpacity: Number(sceneOpacity.toFixed(4)),
    scenePointerEvents: window.getComputedStyle(scene).pointerEvents,
    sceneInert: Boolean(scene.inert),
    layers,
    zeroOpacityCount: zeroOpacity.length,
    zeroOpacity,
    lowOpacityWithPointer,
    pointerViolations
  };
}

function getSignature() {
  const sceneSig = scenes.map((scene) => {
    const cs = window.getComputedStyle(scene);
    return [scene.dataset.sceneId, cs.opacity, cs.pointerEvents, cs.zIndex, String(scene.inert), scene.getAttribute('aria-hidden')].join('|');
  });
  const layerSig = motionLayers.map((el) => {
    const cs = window.getComputedStyle(el);
    return [el.className, cs.opacity, cs.transform, cs.pointerEvents, cs.filter].join('|');
  });
  return [...sceneSig, ...layerSig].join('\n');
}

function updateUi() {
  const percentValue = Math.round(state.p * 1000);
  if (scrubInput && document.activeElement !== scrubInput) scrubInput.value = String(percentValue);
  if (scrubInput) {
    scrubInput.setAttribute('aria-valuetext', faPercent(state.p));
    if (document.activeElement === scrubInput) scrubInput.value = String(percentValue);
  }
  if (scrubOutput) scrubOutput.textContent = faPercent(state.p);
  if (progressLabel) progressLabel.textContent = faPercent(state.p);
  if (progressFill) progressFill.style.width = `${(state.p * 100).toFixed(2)}%`;

  railButtons.forEach((btn, i) => {
    if (i === state.activeIndex) btn.setAttribute('aria-current', 'true');
    else btn.setAttribute('aria-current', 'false');
  });

  if (readout) {
    const activeScene = scenes[state.activeIndex];
    const activeOpacity = parseFloat(activeScene?.style.opacity || '0');
    let maxBlur = 0;
    let locked = 0;
    motionLayers.forEach((el) => {
      const cs = window.getComputedStyle(el);
      if (cs.pointerEvents === 'none') locked += 1;
      const match = /blur\(([\d.]+)px\)/.exec(cs.filter || '');
      if (match) maxBlur = Math.max(maxBlur, parseFloat(match[1]) || 0);
    });
    readout.textContent = `صحنه: ${faDigits(state.activeIndex + 1)} — ${SCENES[state.activeIndex].label} | شفافیت: ${faDecimal(activeOpacity, 2)} | محو: ${faDigits(maxBlur)} | قفل اشاره: ${faDigits(locked)}`;
  }
}

/* ---------- Controller: one timeline, all inputs ---------- */

function cancelAnimation(resolveValue = { done: false, cancelled: true }) {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  state.tokens += 1;
  if (animResolve) {
    const resolve = animResolve;
    animResolve = null;
    resolve(resolveValue);
  }
}

function setProgressInstant(p) {
  cancelAnimation();
  state.p = clamp01(p);
  state.targetP = state.p;
  render(state.p);
  return state.p;
}

function animateTo(target, duration = 560) {
  target = clamp01(target);
  cancelAnimation({ done: false, cancelled: true });
  const token = ++state.tokens;
  state.targetP = target;
  const from = state.p;
  const dur = state.reduced ? 0 : Math.max(0, duration);

  return new Promise((resolve) => {
    if (dur <= 0 || Math.abs(target - from) < 0.0001) {
      state.p = target;
      render(state.p);
      resolve({ done: true, cancelled: false, p: state.p });
      return;
    }
    animResolve = resolve;
    const start = performance.now();
    const step = (now) => {
      if (token !== state.tokens) return;
      const raw = clamp01((now - start) / dur);
      const eased = easeInOutCubic(raw);
      state.p = from + (target - from) * eased;
      render(state.p);
      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
        state.p = target;
        render(state.p);
        const done = animResolve;
        animResolve = null;
        if (done) done({ done: true, cancelled: false, p: state.p });
      }
    };
    rafId = requestAnimationFrame(step);
  });
}

function nudge(deltaP, duration = 520) {
  const base = state.targetP;
  const target = clamp01(base + deltaP);
  state.targetP = target;
  return animateTo(target, duration);
}

/* ---------- Showcase, stories, hotspots ---------- */

function updateShowcase() {
  const product = PRODUCTS[state.product];
  if (!product) return;
  if (showcaseName) showcaseName.textContent = product.name;
  if (showcaseDesc) showcaseDesc.textContent = product.desc;
  if (showcaseCode) showcaseCode.textContent = product.code;
  if (showcaseWeight) showcaseWeight.textContent = product.weight;
  if (showcasePrice) showcasePrice.textContent = product.price;
  if (showcaseImage) {
    showcaseImage.src = product.image;
    showcaseImage.alt = product.alt;
  }
  thumbs.forEach((btn, i) => {
    const active = i === state.product;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function updateStory() {
  const count = storyCards.length;
  if (!count || !storyTrack) return;
  state.story = ((state.story % count) + count) % count;
  const firstCard = storyCards[0];
  const gap = parseFloat(window.getComputedStyle(storyTrack).columnGap || window.getComputedStyle(storyTrack).gap) || 12;
  const step = firstCard.getBoundingClientRect().width + gap;
  // RTL flex row: positive translate moves right, bringing the next (left) card in.
  storyTrack.style.transform = `translateX(${(state.story * step).toFixed(2)}px)`;
  storyCards.forEach((card, i) => card.classList.toggle('is-active', i === state.story));
  if (storyStatus) storyStatus.textContent = `روایت ${faDigits(state.story + 1)} از ${faDigits(count)}`;
}

function updateHotspot() {
  const item = HOTSPOTS[state.hotspot] || HOTSPOTS[0];
  if (hotspotTitle) hotspotTitle.textContent = item.title;
  if (hotspotText) hotspotText.textContent = item.text;
  if (hotspotCode) hotspotCode.textContent = item.code;
  hotspotButtons.forEach((btn, i) => {
    const active = i === state.hotspot;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

/* ---------- Toast and route stubs ---------- */

let toastTimer = 0;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 2800);
}

function wireRouteStubs() {
  $$('[data-route-stub]').forEach((el) => {
    el.addEventListener('click', (event) => {
      event.preventDefault();
      const slug = el.dataset.routeStub || '';
      if (slug === 'home') {
        pagePills.forEach((pill) => pill.removeAttribute('aria-current'));
        const home = pagePills.find((pill) => pill.dataset.routeStub === 'home');
        home?.setAttribute('aria-current', 'page');
        try { window.history.replaceState(null, '', '#/'); } catch { /* file fallback */ }
        showToast('خانه — پروتوتایپ لندینگ و حرکت');
        return;
      }
      if (el.dataset.page) {
        pagePills.forEach((pill) => pill.removeAttribute('aria-current'));
        el.setAttribute('aria-current', 'page');
        try { window.history.replaceState(null, '', `#/${slug}`); } catch { /* file fallback */ }
        showToast(`مسیر «${el.textContent.trim()}» در مرحله ۱آ فقط جای‌نگهدار است.`);
        return;
      }
      showToast('این اقدام در مرحله ۱آ فقط جای‌نگهدار است؛ عملیات واقعی انجام نشد.');
    });
  });
}

/* ---------- Inspector toggle & tests ---------- */

function setInspector(visible) {
  state.inspector = Boolean(visible);
  body.dataset.inspector = state.inspector ? 'on' : 'off';
  inspectorToggle?.setAttribute('aria-expanded', state.inspector ? 'true' : 'false');
  if (inspectorToggle) inspectorToggle.setAttribute('aria-label', state.inspector ? 'پنهان‌کردن بازرس حرکت' : 'نمایش بازرس حرکت');
  render(state.p);
}

function getTestLabel(kind) {
  return {
    forward: 'اسکراب جلو',
    reverse: 'بازگشت معکوس',
    stress: 'تست تغییر سریع',
    reset: 'بازنشانی'
  }[kind] || kind;
}

async function runTest(kind) {
  if (state.testing) return { ok: false, busy: true };
  state.testing = true;
  testButtons.forEach((btn) => { btn.disabled = true; });
  setTestStatus(`در حال اجرا: ${getTestLabel(kind)}…`, 'running');
  let ok = false;
  let detail = '';

  try {
    if (kind === 'forward') {
      await animateTo(1, 1100);
      const audit = getAudit();
      ok = state.p === 1 && audit.sceneIndex === S - 1 && audit.zeroOpacityCount === 0 && audit.pointerViolations.length === 0;
      detail = `پایان: ${faPercent(state.p)} • صحنه ${faDigits(audit.sceneIndex + 1)} • صفر گره شفافیت‌صفر: ${faDigits(audit.zeroOpacityCount)}`;
    } else if (kind === 'reverse') {
      await animateTo(0, 1100);
      const audit = getAudit();
      ok = state.p === 0 && audit.sceneIndex === 0 && audit.zeroOpacityCount === 0 && audit.pointerViolations.length === 0;
      detail = `بازگشت: ${faPercent(state.p)} • صحنه ${faDigits(audit.sceneIndex + 1)} • صفر گره شفافیت‌صفر: ${faDigits(audit.zeroOpacityCount)}`;
    } else if (kind === 'stress') {
      await animateTo(0, 40);
      const before = getSignature();
      const sequence = [1, 0.12, 0.88, 0.25, 0.78, 0.4, 0.66, 0.5, 1, 0, 0.55, 0];
      for (const target of sequence) {
        await animateTo(target, 55);
      }
      await animateTo(0, 60);
      const after = getSignature();
      const audit = getAudit();
      ok = state.p === 0 && before === after && audit.zeroOpacityCount === 0 && audit.pointerViolations.length === 0;
      detail = `پایان: ${faPercent(state.p)} • تکرار یکسان: ${before === after ? 'بله' : 'خیر'} • صفر گره شفافیت‌صفر: ${faDigits(audit.zeroOpacityCount)}`;
    } else if (kind === 'reset') {
      await animateTo(0, 420);
      const audit = getAudit();
      ok = state.p === 0 && audit.sceneIndex === 0 && audit.zeroOpacityCount === 0;
      detail = `بازنشانی: ${faPercent(state.p)} • صحنه ۰۱`;
    } else {
      detail = 'آزمون ناشناخته';
    }
  } catch (error) {
    ok = false;
    detail = error?.message || String(error);
  }

  testButtons.forEach((btn) => { btn.disabled = false; });
  state.testing = false;
  setTestStatus(`${getTestLabel(kind)}: ${ok ? 'موفق' : 'ناموفق'} — ${detail}`, ok ? 'pass' : 'fail');
  return { ok, kind, p: state.p, detail, telemetry: getTelemetry(), audit: getAudit() };
}

/* ---------- Input wiring (all feed the same controller) ---------- */

function wireInputs() {
  // Wheel / trackpad scrub: normalized delta -> same controller.
  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey) return; // keep pinch zoom untouched
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const normalized = Math.max(-0.25, Math.min(0.25, (raw * unit) / (window.innerHeight * 2.2)));
    if (normalized === 0) return;
    setTestStatus(`اسکراب چرخ: ${faPercent(clamp01(state.targetP + normalized))}`, 'idle');
    nudge(normalized, 460);
  }, { passive: false });

  // Keyboard: RTL-friendly ArrowLeft/PageDown = forward; ArrowRight/PageUp = back.
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.key === 'ArrowLeft' || event.key === 'PageDown') {
      event.preventDefault();
      animateTo(nextTarget(), 560);
    } else if (event.key === 'ArrowRight' || event.key === 'PageUp') {
      event.preventDefault();
      animateTo(prevTarget(), 560);
    } else if (event.key === 'Home') {
      event.preventDefault();
      animateTo(0, 560);
    } else if (event.key === 'End') {
      event.preventDefault();
      animateTo(1, 560);
    }
  });

  // Touch swipe scrub on the stage (not on controls).
  let touchY = null;
  let touchStartP = 0;
  const stage = $('.stage');
  stage?.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) return;
    if (event.target.closest('button, a, input, [data-story-track]')) return;
    touchY = event.touches[0].clientY;
    touchStartP = state.p;
  }, { passive: true });
  stage?.addEventListener('touchmove', (event) => {
    if (touchY === null || event.touches.length !== 1) return;
    event.preventDefault();
    const dy = touchY - event.touches[0].clientY;
    setProgressInstant(clamp01(touchStartP + dy / (window.innerHeight * 0.9)));
  }, { passive: false });
  stage?.addEventListener('touchend', () => { touchY = null; }, { passive: true });
  stage?.addEventListener('touchcancel', () => { touchY = null; }, { passive: true });
}

function wireControls() {
  railButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.jump);
      animateTo(jumpTarget(index), state.reduced ? 0 : 620);
    });
  });

  navPrev?.addEventListener('click', () => animateTo(prevTarget(), 600));
  navNext?.addEventListener('click', () => animateTo(nextTarget(), 600));

  scrubInput?.addEventListener('input', () => {
    cancelAnimation();
    const p = clamp01(Number(scrubInput.value) / 1000);
    state.p = p;
    state.targetP = p;
    setTestStatus(`اسکراب دستی: ${faPercent(p)}`, 'idle');
    render(p);
  });

  testButtons.forEach((btn) => {
    btn.addEventListener('click', () => runTest(btn.dataset.test));
  });

  thumbs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.product = Number(btn.dataset.thumb) || 0;
      updateShowcase();
    });
  });

  storyPrev?.addEventListener('click', () => {
    state.story -= 1;
    updateStory();
  });
  storyNext?.addEventListener('click', () => {
    state.story += 1;
    updateStory();
  });

  hotspotButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.hotspot = Number(btn.dataset.hotspot) || 0;
      updateHotspot();
    });
  });

  inspectorToggle?.addEventListener('click', () => setInspector(!state.inspector));

  window.addEventListener('resize', () => {
    updateStory();
  });
}

/* ---------- Boot ---------- */

function boot() {
  body.dataset.reduced = state.reduced ? 'true' : 'false';
  body.dataset.inspector = state.inspector ? 'on' : 'off';
  inspectorToggle?.setAttribute('aria-expanded', state.inspector ? 'true' : 'false');

  wireRouteStubs();
  wireControls();
  wireInputs();

  updateShowcase();
  updateHotspot();
  updateStory();
  render(state.p);
  updateUi();

  // Recompute story slide step after fonts/images settle.
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      updateStory();
      render(state.p);
    }).catch(() => {});
  }
  window.addEventListener('load', () => {
    updateStory();
  });

  mq.addEventListener('change', (event) => {
    state.reduced = event.matches;
    body.dataset.reduced = state.reduced ? 'true' : 'false';
    render(state.p);
  });

  // After fonts settle, capture a deterministic return point for QA.
  window.__motion = {
    scenes: SCENES,
    get p() { return state.p; },
    getState: () => ({ ...state }),
    setProgress: (p) => setProgressInstant(p),
    animateTo,
    runTest,
    getTelemetry,
    getAudit,
    getSignature,
    nextTarget,
    prevTarget,
    jumpTarget,
    setStory: (index) => { state.story = Number(index) || 0; updateStory(); },
    setHotspot: (index) => { state.hotspot = Number(index) || 0; updateHotspot(); },
    setShowcase: (index) => { state.product = Number(index) || 0; updateShowcase(); }
  };
  document.documentElement.dataset.motionReady = 'true';
}

boot();
