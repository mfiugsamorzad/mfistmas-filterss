// MFIstmas filteRSS – wersja przeglądarkowa.
//
// Obraz z kamery (getUserMedia) jest rysowany na <canvas> odbity lustrzanie,
// a efekty są nakładane bezpośrednio na niego. MediaPipe (Hand Landmarker
// i Face Detector) działa w przeglądarce (WebAssembly/WebGL) – obraz z kamery
// NIGDZIE nie jest wysyłany.

import {
  FilesetResolver,
  HandLandmarker,
  FaceDetector,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

import {
  FIST, WAVE, PEACE, THUMBS_UP,
  classifyGesture, WaveTracker, GestureStabilizer, Cooldown,
} from "./gesty.js";
import * as fx from "./efekty.js";
import { Quiz, QuizView } from "./quiz.js";

// =============================================================================
// KONFIGURACJA (te same wartości co w swiateczne_lustro.py)
// =============================================================================

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const HAND_MODEL = "models/hand_landmarker.task";
const FACE_MODEL = "models/blaze_face_short_range.tflite";

const COOLDOWNS = { [WAVE]: 3.0, [THUMBS_UP]: 2.0 }; // s – blokada ponownego wyzwolenia
const SANTA_DURATION = 3.4;   // czas przelotu sań (s)
const TREE_SHOW_TIME = 5.0;   // jak długo widać choinkę (s)
const HAT_SHOW_TIME = 8.0;    // gest V zakłada czapkę na tyle sekund
const HAT_WIDTH_SCALE = 1.6;  // szerokość czapki względem szerokości głowy
const HAT_FOREHEAD_UP = 0.85; // czoło: tyle rozstawów oczu nad linią oczu
const HAT_ANCHOR = [0.5, 0.85]; // punkt hat.png (ułamki szer./wys.), który trafia na czoło
const MAX_CANVAS_HEIGHT = 1080; // ograniczenie rozdzielczości rysowania (wydajność)
// Wielkość interfejsu (kafelki, panel quizu, przycisk, logo) względem wysokości ekranu.
// 1.0 = jak w pierwszej wersji; mniejsza wartość = mniejsze ramki (np. na dużym ekranie).
const UI_SCALE = 0.72;

// Grafiki i czcionki leżą w grafiki/ i czcionki/. Na GitHub Pages są obok
// index.html; przy uruchomieniu lokalnym z folderu web/ – piętro wyżej.
const ASSET_BASES = ["grafiki/", "../grafiki/"];
const ASSETS = {
  santa: "santa.png",
  hat: "hat.png",
  tree: "tree.png",
  snowflake: "snowflake.png",
  logo: "logo_rss.png",
  // Logo aplikacji: w prawym górnym rogu obrazu, na ekranie startowym i jako ikona karty
  appLogo: "logo_filterss.png",
};

// =============================================================================
// ELEMENTY STRONY I STAN
// =============================================================================

const canvas = document.getElementById("scena");
const ctx = canvas.getContext("2d");
const video = document.getElementById("kamera");
const startScreen = document.getElementById("start");
const startBtn = document.getElementById("start-przycisk");
const statusEl = document.getElementById("status");

const state = {
  assets: null,
  handLandmarker: null,
  faceDetector: null,
  scene: null,
  debug: false,
  useFace: true,
  garland: true,
  hands: [],
  faces: null,
  active: new Set(),
  prevActive: new Set(),
  lastVideoTime: -1,
  prevT: performance.now() / 1000,
  fps: 0,
  fpsShown: 0,
  fpsShownT: 0,
  layout: null,
};

const waveTracker = new WaveTracker();
const stabilizer = new GestureStabilizer();
const cooldown = new Cooldown(COOLDOWNS);
const quiz = new Quiz();

// Do testów: window.lustro.forceGestures = new Set(["PEACE"]) wymusza aktywne gesty.
window.lustro = { state, quiz, forceGestures: null, locateFaces: (...a) => locateFaces(...a) };

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("blad", isError);
}

// =============================================================================
// WCZYTYWANIE ZASOBÓW I MODELI
// =============================================================================

function loadImageFrom(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function loadImage(name) {
  for (const base of ASSET_BASES) {
    try {
      return await loadImageFrom(base + name);
    } catch {
      /* spróbuj następnej lokalizacji */
    }
  }
  console.warn(`Nie udało się wczytać ${name} – użyję grafiki zastępczej.`);
  return null;
}

function showAppLogo(trimmed) {
  if (!trimmed) return; // brak pliku -> zostaje napis "MFIstmas filteRSS"
  const src = trimmed.toDataURL();
  document.getElementById("start-logo-aplikacji").src = src;
  document.querySelector(".karta").classList.add("ma-logo");
  const icon = document.createElement("link"); // ikona karty przeglądarki
  icon.rel = "icon";
  icon.href = src;
  document.head.appendChild(icon);
}

async function loadAssets() {
  const entries = await Promise.all(
    Object.entries(ASSETS).map(async ([key, file]) => [key, await loadImage(file)]),
  );
  const raw = Object.fromEntries(entries);
  // Przycięte przezroczyste marginesy – logo ma właściwą wielkość i jest wyśrodkowane
  if (raw.logo) document.getElementById("start-logo").src = fx.trimTransparent(raw.logo).toDataURL();
  const appLogo = raw.appLogo ? fx.trimTransparent(raw.appLogo) : null;
  showAppLogo(appLogo);
  return {
    santa: raw.santa ? fx.trimTransparent(raw.santa) : null, // brak -> baner "HO HO HO"
    hat: raw.hat ? fx.trimTransparent(raw.hat) : fx.fallbackHat(),
    tree: raw.tree ? fx.trimTransparent(raw.tree) : fx.fallbackTree(),
    snowflake: raw.snowflake ? fx.trimTransparent(raw.snowflake) : fx.fallbackSnowflake(),
    logo: raw.logo ? fx.trimTransparent(raw.logo) : null,
    appLogo,
  };
}

/** Tworzy zadanie MediaPipe na GPU, a gdy się nie da – na CPU. */
async function createTask(TaskClass, vision, options) {
  for (const delegate of ["GPU", "CPU"]) {
    try {
      return await TaskClass.createFromOptions(vision, {
        ...options,
        baseOptions: { ...options.baseOptions, delegate },
      });
    } catch (err) {
      console.warn(`${TaskClass.name}: delegat ${delegate} niedostępny`, err);
    }
  }
  throw new Error(`Nie udało się uruchomić ${TaskClass.name}`);
}

async function loadModels() {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  const [handLandmarker, faceDetector] = await Promise.all([
    createTask(HandLandmarker, vision, {
      baseOptions: { modelAssetPath: HAND_MODEL },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }),
    createTask(FaceDetector, vision, {
      baseOptions: { modelAssetPath: FACE_MODEL },
      // IMAGE: ten sam detektor pracuje na całej klatce i na powiększonych wycinkach
      runningMode: "IMAGE",
      minDetectionConfidence: 0.6, // wyższy próg = mniej "twarzy" w tle
    }).catch((err) => {
      console.warn("Detekcja twarzy niedostępna – czapka będzie nad palcami.", err);
      return null;
    }),
  ]);
  return { handLandmarker, faceDetector };
}

// =============================================================================
// SCENA I UKŁAD OBRAZU
// =============================================================================

class Scene {
  constructor(w, h, assets) {
    Object.assign(this, { w, h });
    // Skala efektów – względem krótszego boku (telefon w pionie też wygląda dobrze)
    this.s = Math.min(w, h) / 540;
    // Skala interfejsu – na ekranie poziomym ułamek wysokości (UI_SCALE),
    // na telefonie w pionie ograniczona szerokością ekranu
    this.ui = Math.min((h / 540) * UI_SCALE, w / 480);
    this.hud = new fx.Hud(w, h, ctx, this.ui);
    this.sparkles = new fx.Sparkles(this.s);
    this.snow = new fx.SnowEffect(w, h, assets.snowflake);
    this.santa = new fx.SantaEffect(w, h, assets.santa, SANTA_DURATION);
    this.hat = new fx.HatEffect(assets.hat, HAT_SHOW_TIME, HAT_ANCHOR, HAT_WIDTH_SCALE, HAT_FOREHEAD_UP);
    this.tree = new fx.TreeEffect(w, h, assets.tree, TREE_SHOW_TIME, this.hud.height + 6 * this.ui);
    // W rogu obrazu: logo aplikacji, a gdy go brak – logo samorządu
    // (logo aplikacji jest prawie kwadratowe, więc dostaje więcej wysokości niż szerokie logo RSS)
    const maxW = w < h ? 0.32 : 0.24;
    if (assets.appLogo) this.logo = new fx.Logo(w, h, assets.appLogo, 108 * this.ui, this.ui, maxW);
    else this.logo = assets.logo ? new fx.Logo(w, h, assets.logo, 70 * this.ui, this.ui, maxW) : null;
    this.garland = new fx.Garland(w, h, this.logo ? this.logo.left - this.logo.margin : null);
    this.quizView = new QuizView(w, h, this.ui, this.logo ? this.logo.bottom : 0);
  }
}

/** Rozdzielczość płótna = rozmiar okna (z limitem), scena skalowana do niej. */
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const h = Math.min(Math.round(window.innerHeight * dpr), MAX_CANVAS_HEIGHT);
  const w = Math.round((h * window.innerWidth) / window.innerHeight);
  canvas.width = w;
  canvas.height = h;
  state.layout = null;
  if (state.assets) state.scene = new Scene(w, h, state.assets);
}

/**
 * Obraz z kamery wypełnia cały ekran (jak object-fit: cover) – skalowanie
 * jednakowe w poziomie i w pionie, więc obraz nie jest zniekształcony.
 */
function computeLayout() {
  const vw = video.videoWidth, vh = video.videoHeight;
  const cw = canvas.width, ch = canvas.height;
  const s = Math.max(cw / vw, ch / vh);
  const dw = vw * s, dh = vh * s;
  return { vw, vh, cw, ch, dw, dh, ox: (cw - dw) / 2, oy: (ch - dh) / 2 };
}

/**
 * Współrzędne znormalizowane MediaPipe (0..1 względem klatki kamery) ->
 * piksele płótna PO odbiciu lustrzanym (x' = szerokość - x).
 */
function toCanvas(nx, ny) {
  const L = state.layout;
  return [L.cw - (L.ox + nx * L.dw), L.oy + ny * L.dh];
}

// =============================================================================
// DETEKCJA (dłonie + twarz) I LOGIKA WYZWALANIA
// =============================================================================

// =============================================================================
// TWARZE Z DALEKA – detekcja na powiększonych wycinkach (jak lustro/twarz.py)
// =============================================================================
// Detektor zmniejsza CAŁĄ klatkę do 128×128 px, więc twarz osoby stojącej 2–4 m
// od kamery (50–120 px w obrazie 1280×720) staje się plamką kilku pikseli i nie
// jest wykrywana. Dlatego przeszukujemy też wycinki o boku ok. 3,5–4 szerokości
// twarzy: wokół śledzonych głów i (przy zakładaniu czapki) przy dłoni ze znakiem V.

const FULL_FRAME_EVERY_N = 6; // gdy czapka już siedzi: cała klatka co tyle klatek (nowe twarze)
const CROP_MAX = 192;         // bok wycinka przekazywanego detektorowi (px)
const cropCanvas = document.createElement("canvas");
const cropCtx = cropCanvas.getContext("2d");

/** Kwadraty [x0, y0, x1, y1] (piksele płótna) do przeszukania w tej klatce. */
function searchRegions(headTargets, hand, frameIdx) {
  const square = (cx, cy, size) => [cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2];
  const minSize = 0.17 * canvas.height;
  const regions = headTargets.map(([cx, cy, fw]) => square(cx, cy, Math.max(3.5 * fw, minSize)));
  if (!headTargets.length && hand) {
    // Szerokość twarzy ≈ 1,6 "rozmiaru dłoni", więc wycinek 6 × rozmiar dłoni ≈ 3,75
    // szerokości twarzy. Głowa jest zwykle obok dłoni z V: nad nią, z lewej lub z prawej –
    // sprawdzamy jednego kandydata na klatkę, na zmianę.
    const s = hand.handSize, [hx, hy] = hand.palmCenter;
    const candidates = [[hx, hy - 0.5 * s], [hx - 3.5 * s, hy - 0.5 * s], [hx + 3.5 * s, hy - 0.5 * s]];
    regions.push(square(...candidates[frameIdx % candidates.length], 6 * s));
  }
  return regions;
}

/**
 * Wynik detektora -> twarz we współrzędnych płótna. (sx, sy, sw, sh) to fragment
 * klatki kamery (piksele wideo), na którym działał detektor, a imgW × imgH –
 * rozmiar obrazu podanego detektorowi.
 */
function toFace(d, sx, sy, sw, sh, imgW, imgH) {
  const L = state.layout;
  const kp = (i) => toCanvas((sx + d.keypoints[i].x * sw) / L.vw, (sy + d.keypoints[i].y * sh) / L.vh);
  const e1 = kp(0), e2 = kp(1); // 0, 1 = oczy
  const bb = d.boundingBox;
  const vx = sx + (bb.originX * sw) / imgW, vy = sy + (bb.originY * sh) / imgH;
  const vwid = (bb.width * sw) / imgW, vhei = (bb.height * sh) / imgH;
  return {
    eyeLeft: e1[0] <= e2[0] ? e1 : e2,
    eyeRight: e1[0] <= e2[0] ? e2 : e1,
    box: {
      x: L.cw - (L.ox + ((vx + vwid) / L.vw) * L.dw), // odbicie lustrzane
      y: L.oy + (vy / L.vh) * L.dh,
      width: (vwid / L.vw) * L.dw,
      height: (vhei / L.vh) * L.dh,
    },
  };
}

/** Ta sama twarz znaleziona w kilku wycinkach -> zostaje jedna (największa). */
function dedupeFaces(faces) {
  const c = (f) => [f.box.x + f.box.width / 2, f.box.y + f.box.height / 2];
  const kept = [];
  for (const f of faces.sort((a, b) => b.box.width - a.box.width)) {
    const [fx, fy] = c(f);
    if (kept.every((k) => Math.hypot(fx - c(k)[0], fy - c(k)[1]) > 0.5 * Math.max(f.box.width, k.box.width))) kept.push(f);
  }
  return kept;
}

function locateFaces(regions, fullFrame) {
  const L = state.layout;
  const faces = [];
  if (fullFrame) {
    const det = state.faceDetector.detect(video);
    for (const d of det.detections || []) faces.push(toFace(d, 0, 0, L.vw, L.vh, L.vw, L.vh));
  }
  for (const [x0, y0, x1, y1] of regions) {
    // kwadrat na płótnie (odbitym lustrzanie) -> prostokąt w klatce kamery
    const sx = Math.max(0, ((L.cw - x1 - L.ox) / L.dw) * L.vw);
    const ex = Math.min(L.vw, ((L.cw - x0 - L.ox) / L.dw) * L.vw);
    const sy = Math.max(0, ((y0 - L.oy) / L.dh) * L.vh);
    const ey = Math.min(L.vh, ((y1 - L.oy) / L.dh) * L.vh);
    const sw = ex - sx, sh = ey - sy;
    if (sw < 24 || sh < 24) continue;
    const k = CROP_MAX / Math.max(sw, sh);
    cropCanvas.width = Math.round(sw * k);
    cropCanvas.height = Math.round(sh * k);
    cropCtx.drawImage(video, sx, sy, sw, sh, 0, 0, cropCanvas.width, cropCanvas.height);
    const det = state.faceDetector.detect(cropCanvas);
    for (const d of det.detections || []) faces.push(toFace(d, sx, sy, sw, sh, cropCanvas.width, cropCanvas.height));
  }
  return dedupeFaces(faces);
}

function detect(nowMs, now) {
  const scene = state.scene;
  const res = state.handLandmarker.detectForVideo(video, nowMs);
  state.hands = (res.landmarks || []).map((lms) => classifyGesture(lms.map((p) => toCanvas(p.x, p.y))));
  const gestures = window.lustro.forceGestures ?? stabilizer.update(new Set(state.hands.map((h) => h.gesture)));
  // W trybie QUIZ gesty nie wyzwalają efektów – dłonie służą do odpowiadania
  state.active = quiz.on ? new Set() : gestures;

  // QUIZ: ocena odpowiedzi pokazanej na palcach
  if (quiz.update(now, state.hands) === "correct") {
    scene.sparkles.burst(...scene.quizView.center(), 45, [fx.GOLD, fx.WHITE, fx.ICE]);
    for (const hi of state.hands) scene.sparkles.burst(...hi.palmCenter, 25);
    if (quiz.score % 3 === 0 && !scene.santa.active) scene.santa.trigger(now); // co 3. dobra odpowiedź – sanie!
  }

  const handWith = (g) => state.hands.find((h) => h.gesture === g) || null;

  // Twarz – tylko gdy czapka jest lub zaraz będzie widoczna (oszczędność mocy).
  // Wycinki wokół śledzonych głów i przy dłoni z V; cała klatka, gdy nikogo nie
  // śledzimy, i co FULL_FRAME_EVERY_N klatek (nowe osoby z bliska).
  state.frameIdx = (state.frameIdx || 0) + 1;
  state.faces = null;
  if (state.useFace && state.faceDetector && (state.active.has(PEACE) || scene.hat.visible(now))) {
    const targets = scene.hat.headTargets();
    const regions = searchRegions(targets, handWith(PEACE), state.frameIdx);
    const full = !targets.length || state.frameIdx % FULL_FRAME_EVERY_N === 0;
    state.faces = locateFaces(regions, full);
  }

  // Rozbłysk iskier w miejscu dłoni, gdy gest właśnie się pojawił
  for (const g of state.active) {
    if (state.prevActive.has(g)) continue;
    const hi = handWith(g);
    if (!hi) continue;
    if (g === FIST) scene.sparkles.burst(...hi.palmCenter, 18, [fx.ICE, fx.WHITE]);
    else if (g === PEACE) scene.sparkles.burst((hi.pts[8][0] + hi.pts[12][0]) / 2, (hi.pts[8][1] + hi.pts[12][1]) / 2, 18);
    else if (g === THUMBS_UP) scene.sparkles.burst(...hi.pts[4], 18);
  }
  state.prevActive = state.active;

  const openHand = handWith(WAVE);
  if (waveTracker.update(now, state.active.has(WAVE) ? openHand : null) &&
      !scene.santa.active && cooldown.ready(WAVE, now)) {
    scene.santa.trigger(now);
    cooldown.fire(WAVE, now);
    if (openHand) scene.sparkles.burst(...openHand.palmCenter, 28);
  }
  if (state.active.has(THUMBS_UP) && cooldown.ready(THUMBS_UP, now)) {
    if (now > scene.tree.until) scene.sparkles.burst(...scene.tree.center(), 30);
    scene.tree.trigger(now);
    cooldown.fire(THUMBS_UP, now);
  }
  scene.hat.update(now, state.active.has(PEACE), handWith(PEACE), state.faces);
}

// =============================================================================
// PĘTLA GŁÓWNA
// =============================================================================

function frame() {
  requestAnimationFrame(frame);
  const scene = state.scene;
  if (!scene || video.readyState < 2 || !video.videoWidth) return;
  if (!state.layout) state.layout = computeLayout();

  const nowMs = performance.now();
  const now = nowMs / 1000;
  const dt = Math.min(now - state.prevT, 0.1);
  state.prevT = now;
  if (dt > 0) state.fps = state.fps ? 0.92 * state.fps + 0.08 / dt : 1 / dt;
  if (now - state.fpsShownT > 0.5) {
    state.fpsShown = Math.round(state.fps);
    state.fpsShownT = now;
  }

  // Detekcja tylko dla NOWEJ klatki z kamery
  if (video.currentTime !== state.lastVideoTime) {
    state.lastVideoTime = video.currentTime;
    detect(nowMs, now);
  }
  scene.snow.update(dt, state.active.has(FIST), now);
  scene.sparkles.update(dt);

  // 1. BAZA: klatka z kamery, odbita lustrzanie – bez żadnych filtrów kolorów
  const L = state.layout;
  ctx.save();
  ctx.translate(L.cw, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, L.ox, L.oy, L.dw, L.dh);
  ctx.restore();

  // 2. Nakładki (od tyłu do przodu)
  if (state.debug) fx.drawDebug(ctx, state.hands, state.faces, scene.s);
  scene.snow.drawFar(ctx);
  scene.hat.draw(ctx, now);
  scene.tree.draw(ctx, now);
  scene.santa.draw(ctx, now, scene.sparkles, dt);
  scene.sparkles.draw(ctx, now);
  scene.snow.drawNear(ctx);
  if (state.garland) scene.garland.draw(ctx, now);
  if (scene.logo) scene.logo.draw(ctx);
  scene.quizView.drawPanel(ctx, quiz, now);
  scene.quizView.drawButton(ctx, quiz.on);
  const info = `${state.fpsShown} FPS   ·   [m] quiz   [d] debug   [f] twarz: ${state.useFace ? "wł." : "wył."}   ` +
    `[g] girlanda   [s] zdjęcie   [Enter] pełny ekran`;
  scene.hud.draw(ctx, state.active, { [WAVE]: cooldown.remaining(WAVE, now) / COOLDOWNS[WAVE] }, info);
}

// =============================================================================
// KAMERA, KLAWIATURA, START
// =============================================================================

function cameraErrorMessage(err) {
  if (!window.isSecureContext) return "Kamera działa tylko na stronie otwartej przez https:// lub localhost.";
  switch (err && err.name) {
    case "NotAllowedError":
      return "Brak zgody na użycie kamery. Zezwól na dostęp (ikona kamery lub kłódki w pasku adresu) i odśwież stronę.";
    case "NotFoundError":
      return "Nie znaleziono kamery. Podłącz kamerę i odśwież stronę.";
    case "NotReadableError":
      return "Kamera jest używana przez inny program (np. Teams, Zoom). Zamknij go i odśwież stronę.";
    default:
      return `Nie udało się uruchomić kamery (${(err && err.message) || err}).`;
  }
}

async function startCamera() {
  startBtn.disabled = true;
  setStatus("Uruchamianie kamery…");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    setStatus(cameraErrorMessage(err), true);
    startBtn.disabled = false;
    return;
  }
  startScreen.hidden = true;
  toggleFullscreen(true);
  resize();
}

function toggleFullscreen(enter = !document.fullscreenElement) {
  if (enter && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (!enter && document.fullscreenElement) document.exitFullscreen?.();
}

function saveScreenshot() {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "_").slice(0, 15);
  canvas.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lustro_${stamp}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}

window.addEventListener("keydown", (e) => {
  if (startScreen.hidden === false) return;
  const k = e.key.toLowerCase();
  if (k === "m") quiz.toggle(performance.now() / 1000);
  else if (k === "d") state.debug = !state.debug;
  else if (k === "f" && state.faceDetector) state.useFace = !state.useFace;
  else if (k === "g") state.garland = !state.garland;
  else if (k === "s") saveScreenshot();
  else if (k === "enter") toggleFullscreen();
});
/** Współrzędne kliknięcia w pikselach płótna (płótno jest skalowane do okna). */
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) * canvas.width) / r.width, ((e.clientY - r.top) * canvas.height) / r.height];
}
canvas.addEventListener("click", (e) => {
  if (state.scene && state.scene.quizView.hitButton(...canvasPoint(e))) quiz.toggle(performance.now() / 1000);
});
canvas.addEventListener("dblclick", (e) => {
  if (!(state.scene && state.scene.quizView.hitButton(...canvasPoint(e)))) toggleFullscreen();
});
window.addEventListener("resize", resize);
startBtn.addEventListener("click", startCamera);

async function init() {
  try {
    setStatus("Ładowanie modeli i grafik…");
    await Promise.all([
      document.fonts.load(`400 16px "DM Sans"`),
      document.fonts.load(`600 16px "DM Sans"`),
    ]).catch(() => {});
    const [assets, models] = await Promise.all([loadAssets(), loadModels()]);
    state.assets = assets;
    state.handLandmarker = models.handLandmarker;
    state.faceDetector = models.faceDetector;
    state.useFace = !!models.faceDetector;
    resize();
    setStatus("Gotowe! Kliknij przycisk i zezwól na dostęp do kamery.");
    startBtn.disabled = false;
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    setStatus(`Nie udało się wczytać aplikacji: ${err.message || err}. Sprawdź połączenie z internetem i odśwież stronę.`, true);
  }
}

init();
