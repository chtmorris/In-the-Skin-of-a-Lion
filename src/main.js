import * as THREE from "three";
import { SoundEngine } from "./audio.js";
import { createNicholas, createNun } from "./characters.js";
import { buildTorontoWorld } from "./world.js";
import { Minimap } from "./minimap.js";

// =========================================================================
// DOM ELEMENTS
// =========================================================================
const canvas = document.getElementById("game-canvas");
const minimapCanvas = document.getElementById("minimap-canvas");
const titleOverlay = document.getElementById("title-overlay");
const hudEl = document.getElementById("hud");
const actTagEl = document.getElementById("act-tag");
const objectiveEl = document.getElementById("objective-text");
const statusPillEl = document.getElementById("status-pill");
const subtitleBoxEl = document.getElementById("subtitle-box");
const subtitleSpeakerEl = document.getElementById("subtitle-speaker");
const subtitleTextEl = document.getElementById("subtitle-text");
const bannerEl = document.getElementById("gta-banner");
const bannerTitleEl = document.getElementById("gta-banner-title");
const bannerSubEl = document.getElementById("gta-banner-sub");
const actionPromptEl = document.getElementById("action-prompt");
const painVignetteEl = document.getElementById("pain-vignette");
const fadeOverlayEl = document.getElementById("fade-overlay");
const missionPassedEl = document.getElementById("mission-passed");
const pauseModalEl = document.getElementById("pause-modal");
const bystanderLayerEl = document.getElementById("bystander-layer");
const skipBtn = document.getElementById("btn-skip");
const muteBtn = document.getElementById("btn-mute");
const pauseBtn = document.getElementById("btn-pause");
const mobileControlsEl = document.getElementById("mobile-controls");
const joyBase = document.getElementById("joy-base");
const joyKnob = document.getElementById("joy-knob");
const btnMobileAction = document.getElementById("btn-mobile-action");
const btnMobileBoost = document.getElementById("btn-mobile-boost");

// =========================================================================
// THREE.JS RENDERER, SCENE, ATMOSPHERIC DUSK/NIGHT LIGHTING
// =========================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const exteriorBg = new THREE.Color(0x0b1220);
const interiorBg = new THREE.Color(0x050406);
scene.background = exteriorBg.clone();
const exteriorFog = new THREE.FogExp2(0x10192a, 0.0078);
const interiorFog = new THREE.FogExp2(0x080607, 0.030);
scene.fog = exteriorFog;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 440);

const hemiLight = new THREE.HemisphereLight(0x526e94, 0x1d1814, 0.72);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xa4c2ea, 0.92);
moonLight.position.set(-48, 78, -32);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 10;
moonLight.shadow.camera.far = 230;
moonLight.shadow.camera.left = -75;
moonLight.shadow.camera.right = 75;
moonLight.shadow.camera.top = 75;
moonLight.shadow.camera.bottom = -75;
scene.add(moonLight);

// Dusk-to-night gradient stars
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(360 * 3);
for (let i = 0; i < 360; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.44;
  const r = 270;
  starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
  starPos[i * 3 + 1] = Math.cos(phi) * r + 10;
  starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
}
starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdbe6f6, size: 1.15, transparent: true, opacity: 0.72 })));

// =========================================================================
// BUILD WORLD, SCULPTED CHARACTERS, ROPE, SOUND, MINIMAP
// =========================================================================
const world = buildTorontoWorld(scene);
const sound = new SoundEngine();
const minimap = new Minimap(minimapCanvas);

const nicholas = createNicholas();
scene.add(nicholas.root);

const heroNun = createNun(true);
scene.add(heroNun.root);

const otherNuns = [];
for (let i = 0; i < 4; i++) {
  const n = createNun(false);
  n.root.position.set(34 + i * 2.4, 0, -1.2 + (i % 2) * 2.2);
  n.root.rotation.y = Math.PI / 2;
  scene.add(n.root);
  otherNuns.push(n);
}

const ropeAnchor = new THREE.Vector3(50, -0.4, 4.5);
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb69562, roughness: 0.92 });
const ropeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 8), ropeMat);
scene.add(ropeMesh);

const nunHalo = new THREE.Mesh(
  new THREE.RingGeometry(0.95, 1.28, 24),
  new THREE.MeshBasicMaterial({ color: 0xf7c552, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
);
nunHalo.visible = false;
scene.add(nunHalo);

// =========================================================================
// GAME STATE
// =========================================================================
const state = {
  screen: "title",
  act: 0,
  subPhase: "",
  t: 0,
  phaseTime: 0,
  gustStrength: 0.28,
  injured: false,
  painFlash: 0,
  painSpasm: 0,
  nextSpasmTime: 7.0,
  cameraShake: 0,

  pos: new THREE.Vector3(50, -11, 6.5),
  vel: new THREE.Vector3(),
  yaw: 0,
  stepTimer: 0,

  ropeLen: 12.2,
  ropeAngleX: 0.08,
  ropeAngleZ: 0.16,
  ropeVelX: 0,
  ropeVelZ: 0,

  nunPos: new THREE.Vector3(48, 0, 1.5),
  nunVel: new THREE.Vector3(),
  nunCaught: false,

  camYaw: Math.PI,
  camPitch: 0.22,
  camDist: 6.4,

  act1Beats: new Set(),
  act3BeatsTriggered: new Set(),
  act4Step: 0,
  drinkRaised: 0
};

// =========================================================================
// INPUT HANDLING (DESKTOP + MOBILE TOUCH)
// =========================================================================
const keys = {};
const joy = { active: false, id: null, dx: 0, dy: 0 };
let mobileBoostHeld = false;
let actionQueued = false;

window.addEventListener("keydown", (e) => {
  const k = e.code;
  keys[k] = true;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) {
    if (state.screen === "playing") e.preventDefault();
  }
  if (k === "Space" && state.act === 1 && state.phaseTime > 3.0) {
    startAct2();
    return;
  }
  if (k === "KeyE" || k === "KeyF" || k === "Enter") {
    actionQueued = true;
  }
  if (k === "KeyM") {
    const m = sound.toggleMute();
    muteBtn.textContent = m ? "🔇" : "🔊";
  }
  if (k === "Escape" || k === "KeyP") {
    if (state.screen === "playing") togglePause(true);
    else if (state.screen === "paused") togglePause(false);
  }
  if (k === "KeyR" && state.screen === "playing" && state.act === 2) {
    startAct2();
  }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });

let mouseDragging = false, lastMouseX = 0, lastMouseY = 0;
canvas.addEventListener("mousedown", (e) => {
  if (state.screen !== "playing" || state.act === 1) return;
  sound.unlock();
  mouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
});
window.addEventListener("mouseup", () => { mouseDragging = false; });
window.addEventListener("mousemove", (e) => {
  if (!mouseDragging || state.screen !== "playing" || state.act === 1) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX; lastMouseY = e.clientY;
  state.camYaw -= dx * 0.0065;
  state.camPitch = Math.max(0.06, Math.min(0.68, state.camPitch + dy * 0.0045));
});

let camTouchId = null, lastTouchX = 0, lastTouchY = 0;
canvas.addEventListener("touchstart", (e) => {
  sound.unlock();
  for (const t of e.changedTouches) {
    if (t.clientX > window.innerWidth * 0.35 && camTouchId === null) {
      camTouchId = t.identifier; lastTouchX = t.clientX; lastTouchY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (state.screen !== "playing" || state.act === 1) return;
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) {
      const dx = t.clientX - lastTouchX; const dy = t.clientY - lastTouchY;
      lastTouchX = t.clientX; lastTouchY = t.clientY;
      state.camYaw -= dx * 0.008;
      state.camPitch = Math.max(0.06, Math.min(0.68, state.camPitch + dy * 0.005));
    }
  }
}, { passive: true });
canvas.addEventListener("touchend", (e) => {
  for (const t of e.changedTouches) if (t.identifier === camTouchId) camTouchId = null;
}, { passive: true });

function updateJoystick(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.38;
  let dx = clientX - cx, dy = clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joy.dx = dx / maxR; joy.dy = dy / maxR;
  joyKnob.style.transform = "translate(" + dx + "px, " + dy + "px)";
}
joyBase.addEventListener("touchstart", (e) => {
  e.preventDefault(); sound.unlock();
  const t = e.changedTouches[0]; joy.active = true; joy.id = t.identifier;
  updateJoystick(t.clientX, t.clientY);
}, { passive: false });
joyBase.addEventListener("touchmove", (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) if (t.identifier === joy.id) updateJoystick(t.clientX, t.clientY);
}, { passive: false });
const resetJoy = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) {
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      joyKnob.style.transform = "translate(0px, 0px)";
    }
  }
};
joyBase.addEventListener("touchend", resetJoy, { passive: true });
joyBase.addEventListener("touchcancel", resetJoy, { passive: true });

btnMobileAction.addEventListener("touchstart", (e) => { e.preventDefault(); sound.unlock(); actionQueued = true; }, { passive: false });
btnMobileAction.addEventListener("click", () => { sound.unlock(); actionQueued = true; });
btnMobileBoost.addEventListener("touchstart", (e) => { e.preventDefault(); sound.unlock(); mobileBoostHeld = true; }, { passive: false });
btnMobileBoost.addEventListener("touchend", () => { mobileBoostHeld = false; }, { passive: true });
btnMobileBoost.addEventListener("mousedown", () => { mobileBoostHeld = true; });
btnMobileBoost.addEventListener("mouseup", () => { mobileBoostHeld = false; });
actionPromptEl.addEventListener("click", () => { sound.unlock(); actionQueued = true; });
skipBtn.addEventListener("click", () => { sound.unlock(); if (state.act === 1) startAct2(); });

function updateTouchVisibility() {
  const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 820;
  mobileControlsEl.classList.toggle("visible", isTouch && state.screen === "playing" && state.act !== 1);
}

// =========================================================================
// UI HELPERS
// =========================================================================
let bannerTimer = null;
function showBanner(title, sub, duration = 3600) {
  bannerTitleEl.textContent = title;
  bannerSubEl.textContent = sub;
  bannerEl.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove("show"), duration);
}

let subtitleTimer = null;
function showSubtitle(speaker, text, duration = 5500) {
  subtitleSpeakerEl.textContent = speaker ? speaker.toUpperCase() : "";
  subtitleTextEl.textContent = text;
  subtitleBoxEl.classList.add("show");
  clearTimeout(subtitleTimer);
  if (duration > 0) {
    subtitleTimer = setTimeout(() => subtitleBoxEl.classList.remove("show"), duration);
  }
}

function setActionPrompt(label) {
  if (label) {
    actionPromptEl.textContent = label;
    actionPromptEl.classList.add("show");
    btnMobileAction.textContent = label.replace(/^[.*?]s*/, "").slice(0, 14);
  } else {
    actionPromptEl.classList.remove("show");
    btnMobileAction.textContent = "ACTION";
  }
}

function flashFade(cb) {
  fadeOverlayEl.classList.add("on");
  setTimeout(() => {
    if (cb) cb();
    setTimeout(() => fadeOverlayEl.classList.remove("on"), 220);
  }, 420);
}

function togglePause(p) {
  state.screen = p ? "paused" : "playing";
  pauseModalEl.classList.toggle("show", p);
  updateTouchVisibility();
}

function renderBystanderBubbles(remarks) {
  bystanderLayerEl.innerHTML = "";
  if (!remarks || remarks.length === 0 || state.act !== 3) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const r of remarks) {
    const p = r.pos.clone().project(camera);
    if (p.z > 1) continue; // behind camera
    const sx = (p.x * 0.5 + 0.5) * w;
    const sy = (-p.y * 0.5 + 0.5) * h;
    // Keep away from minimap/top-right HUD and bottom subtitle bar
    if (sx < 110 || sx > w - 110 || sy < 115 || sy > h - 160) continue;
    const el = document.createElement("div");
    el.className = "bystander-bubble";
    el.textContent = '"' + r.text + '"';
    el.style.left = sx + "px";
    el.style.top = sy + "px";
    bystanderLayerEl.appendChild(el);
  }
}

// =========================================================================
// ACT TRANSITIONS & CHOREOGRAPHED STORY BEATS
// =========================================================================
function startMission() {
  sound.unlock();
  titleOverlay.classList.add("hidden");
  missionPassedEl.classList.remove("show");
  pauseModalEl.classList.remove("show");
  hudEl.classList.add("show");
  state.screen = "playing";
  startAct1();
}

// ACT I: 16-Second Choreographed Panoramic Opening Sequence!
function startAct1() {
  state.act = 1;
  state.subPhase = "act1_panorama";
  state.phaseTime = 0;
  state.act1Beats.clear();
  state.injured = false;
  state.nunCaught = false;
  state.gustStrength = 0.25;
  state.ropeLen = 12.2;
  state.ropeAngleX = 0.05;
  state.ropeAngleZ = 0.14;
  state.ropeVelX = 0.18;
  state.ropeVelZ = 0.08;

  document.body.classList.add("cinema-active");
  skipBtn.classList.remove("show");
  updateTouchVisibility();
  bystanderLayerEl.innerHTML = "";

  scene.background = exteriorBg.clone();
  scene.fog = exteriorFog;
  hemiLight.intensity = 0.72;
  moonLight.intensity = 0.92;
  ropeMesh.visible = true;
  nunHalo.visible = false;
  world.rescueRing.visible = false;
  world.doorRing.visible = false;

  // Position 5 lost nuns walking onto the unfinished Bloor Viaduct deck
  heroNun.root.visible = true;
  heroNun.root.position.set(35, 0.1, 2.8);
  heroNun.root.rotation.y = Math.PI / 2;
  otherNuns.forEach((n, i) => {
    n.root.visible = true;
    n.root.position.set(29 + i * 2.1, 0.1, -1.6 + (i % 2) * 2.4);
    n.root.rotation.y = Math.PI / 2;
  });

  // Start camera on dramatic high panoramic crane overlooking 1917 Toronto & Bloor Viaduct
  camera.position.set(-18, 28, 48);
  camera.lookAt(52, -4, 0);

  sound.setMode("viaduct");
  sound.setGust(0.28);

  actTagEl.textContent = "ACT I — BLOOR VIADUCT, 1917";
  objectiveEl.textContent = "Toronto, October 1917 — The Prince Edward Viaduct under construction.";
  statusPillEl.textContent = "DON VALLEY — DUSK";
  statusPillEl.className = "status-pill";
  setActionPrompt("");

  showBanner("TORONTO, OCTOBER 1917", "The Incomplete Bloor Viaduct — Above the Don Valley", 4200);
  showSubtitle(
    "NARRATOR",
    "Across the dark Don Valley, the massive concrete piers and steel arches of the Prince Edward Viaduct stand half-built against the night wind—while Parliament Street and Cabbagetown glow to the south.",
    4600
  );
}

function startAct2() {
  document.body.classList.remove("cinema-active");
  skipBtn.classList.remove("show");
  state.act = 2;
  state.subPhase = "act2_catch";
  state.phaseTime = 0;
  state.injured = false;
  state.nunCaught = false;
  state.gustStrength = 1.0;
  state.ropeLen = 12.2;
  state.ropeAngleX = 0.08;
  state.ropeAngleZ = 0.18;
  state.ropeVelX = 0.15;
  state.ropeVelZ = 0.15;
  state.camYaw = 0.22;
  state.camPitch = 0.18;
  state.cameraShake = 0.45;
  updateTouchVisibility();

  state.nunPos.set(50.5, 0.2, 6.2);
  state.nunVel.set(0.35, -0.8, 1.55);
  heroNun.root.position.copy(state.nunPos);
  heroNun.root.visible = true;
  nunHalo.visible = true;
  ropeMesh.visible = true;
  world.rescueRing.visible = false;

  // Other 4 nuns recoil at the bridge edge in horror
  otherNuns.forEach((n, i) => {
    n.root.visible = true;
    n.root.position.set(44 + i * 2.2, 0.1, 5.1);
    n.root.rotation.y = 0;
  });

  sound.setMode("viaduct");
  sound.setGust(1.0);
  sound.playGustSurge();

  actTagEl.textContent = "ACT II — THE MID-AIR RESCUE";
  objectiveEl.textContent = "SWING on your rope (WASD / Stick + Space) to CATCH the falling nun!";
  statusPillEl.textContent = "GUST: EXTREME";
  statusPillEl.className = "status-pill danger";
  setActionPrompt("[E] CATCH HER");
  btnMobileBoost.textContent = "SWING";

  showBanner("SHE'S FALLING!", "Swing beneath the arch and catch her mid-air!", 3000);
  showSubtitle("NICHOLAS", "Hold on! I see her—swinging out into the wind!", 4000);
}

function triggerCatchSuccess() {
  state.nunCaught = true;
  state.injured = true;
  state.subPhase = "act2_haul";
  state.phaseTime = 0;
  state.painFlash = 1.0;
  state.cameraShake = 0.6;
  nunHalo.visible = false;
  world.rescueRing.visible = true;

  sound.playCatchAndDislocate();

  objectiveEl.textContent = "SHOULDER DISLOCATED! Swing WEST (A / Left) to haul her onto the lit scaffolding!";
  statusPillEl.textContent = "INJURED: SHOULDER DISLOCATED";
  statusPillEl.className = "status-pill danger";
  setActionPrompt("[E] HAUL TO SCAFFOLDING");

  showBanner("CAUGHT HER — SHOULDER DISLOCATED!", "Refuse to let go — swing West to the golden scaffolding");
  showSubtitle(
    "NICHOLAS",
    "Argh—my shoulder! It tore right out of the socket... Don't look down, Sister. I won't let go!",
    5200
  );
}

// Rich 8-beat dramatic back-and-forth conversation along Parliament Street (Act III)
const act3DialogueBeats = [
  { z: 14, speaker: "THE NUN", text: "Everyone on that bridge saw the wind take me—they think I'm dead in the Don River. Lean your weight on me, Nicholas. Your shoulder is hanging wrong." },
  { z: 42, speaker: "NICHOLAS", text: "Ah—it's out of the socket. Don't stop walking, Sister. Just keep my left side steady." },
  { z: 72, speaker: "THE NUN", text: "People are staring at us—look at how pale you are. Let me take you to St. Michael's Hospital! You need a doctor!" },
  { z: 102, speaker: "NICHOLAS", text: "No hospital. I'm a Macedonian bridge hand—I can't pay doctors, and I don't speak their English well enough. Keep heading south down Parliament Street." },
  { z: 134, speaker: "THE NUN", text: "You saved my life in mid-air and now you're barely able to stand. Where are we going?" },
  { z: 166, speaker: "NICHOLAS", text: "Down to Eastern Avenue. The Ohrida Lake—a Macedonian café. It's dark inside, quiet, like a patio at night back home. A strong drink will quiet this pain." },
  { z: 198, speaker: "THE NUN", text: "A nun walking a bleeding bridge worker down Cabbagetown in the middle of the night... First you held onto me in the wind, now I'm holding onto you." },
  { z: 228, speaker: "NICHOLAS", text: "There—ahead on Eastern Avenue. You see the sign? Ohrida Lake. Just a few more steps..." }
];

function startAct3() {
  flashFade(() => {
    document.body.classList.remove("cinema-active");
    skipBtn.classList.remove("show");
    state.act = 3;
    state.subPhase = "act3_walk";
    state.phaseTime = 0;
    state.injured = true;
    state.gustStrength = 0.12;
    state.nextSpasmTime = 6.5;
    state.act3BeatsTriggered.clear();
    updateTouchVisibility();

    scene.background = exteriorBg.clone();
    scene.fog = exteriorFog;
    hemiLight.intensity = 0.72;
    moonLight.intensity = 0.92;
    ropeMesh.visible = false;
    nunHalo.visible = false;
    world.rescueRing.visible = false;
    world.doorRing.visible = true;
    otherNuns.forEach((n) => { n.root.visible = false; });

    state.pos.set(-20, 0, 12);
    state.vel.set(0, 0, 0);
    state.yaw = 0;
    state.camYaw = Math.PI;
    state.camPitch = 0.20;
    state.camDist = 6.0;
    camera.position.set(-20, 3.1, 6.0);
    camera.lookAt(-20, 1.45, 12);

    nicholas.root.position.copy(state.pos);
    heroNun.root.visible = true;
    heroNun.root.position.set(-18.9, 0, 12);

    sound.setMode("street");

    actTagEl.textContent = "ACT III — PARLIAMENT STREET";
    objectiveEl.textContent = "Walk South down Parliament St with her to Ohrida Lake Restaurant on Eastern Ave.";
    statusPillEl.textContent = "INJURED: DISLOCATED SHOULDER";
    statusPillEl.className = "status-pill warn";
    setActionPrompt("");
    btnMobileBoost.textContent = "HURRY";

    showBanner("ACT III: THE TIDE TURNS", "Parliament Street & Cabbagetown — 1917 Toronto");
    showSubtitle(act3DialogueBeats[0].speaker, act3DialogueBeats[0].text, 6500);
    state.act3BeatsTriggered.add(0);
  });
}

const act4Beats = [
  {
    speaker: "NICHOLAS",
    text: "The Ohrida Lake. Dark as a Macedonian patio at midnight—this is where the laborers come after a twelve-hour shift to forget the cold. Please... pour two glasses. My shoulder is on fire.",
    prompt: "[E] POUR & SHARE A DRINK",
    clink: false
  },
  {
    speaker: "THE NUN",
    text: "A nun drinking in the dark back room of a Macedonian tavern... Here. Drink slowly—your hand is shaking from the shock.",
    prompt: "[E] DRINK TOGETHER",
    clink: true
  },
  {
    speaker: "THE NUN",
    text: "Up on that bridge, I realized how far outside the city I've lived. I chose the habit, stepped away from the mainstream—and people look straight through me.",
    prompt: "[E] LISTEN & SPEAK",
    clink: false
  },
  {
    speaker: "NICHOLAS",
    text: "I know that silence. I came from Macedonia with nothing. We build Toronto's bridges and tunnels in the dark, yet we feel like outcasts in a city that doesn't know our names.",
    prompt: "[E] RAISE A GLASS",
    clink: true
  },
  {
    speaker: "THE NUN",
    text: "Then tonight, neither of us is invisible. Two outsiders on Eastern Avenue—and you caught me out of the wind.",
    prompt: "[E] COMPLETE MISSION",
    clink: false
  }
];

function startAct4() {
  flashFade(() => {
    document.body.classList.remove("cinema-active");
    bystanderLayerEl.innerHTML = "";
    state.act = 4;
    state.subPhase = "act4_scene";
    state.phaseTime = 0;
    state.act4Step = 0;
    state.drinkRaised = 0;
    state.injured = true;
    updateTouchVisibility();

    scene.background = interiorBg.clone();
    scene.fog = interiorFog;
    hemiLight.intensity = 0.24;
    moonLight.intensity = 0.12;
    ropeMesh.visible = false;
    world.doorRing.visible = false;

    const orig = world.interiorOrigin;
    state.pos.set(orig.x - 1.02, 0, orig.z);
    nicholas.root.position.copy(state.pos);
    nicholas.root.rotation.y = Math.PI / 2;

    heroNun.root.visible = true;
    heroNun.root.position.set(orig.x + 1.02, 0, orig.z);
    heroNun.root.rotation.y = -Math.PI / 2;

    state.camYaw = 0.36;
    state.camPitch = 0.15;
    state.camDist = 3.25;
    camera.position.set(orig.x + Math.sin(0.36) * 3.25, 1.68, orig.z + Math.cos(0.36) * 3.25);
    camera.lookAt(orig.x, 1.15, orig.z);

    sound.setMode("restaurant");

    actTagEl.textContent = "ACT IV — OHRIDA LAKE RESTAURANT";
    objectiveEl.textContent = "Share a drink in the dark Macedonian patio on Eastern Avenue.";
    statusPillEl.textContent = "EASTERN AVE — NIGHT PATIO";
    statusPillEl.className = "status-pill";

    showBanner("ACT IV: OHRIDA LAKE RESTAURANT", "Eastern Avenue — A Macedonian Patio at Night");
    applyAct4Beat(0);
  });
}

function applyAct4Beat(idx) {
  const beat = act4Beats[idx];
  if (!beat) { completeMission(); return; }
  showSubtitle(beat.speaker, beat.text, 0);
  setActionPrompt(beat.prompt);
  if (beat.clink) { sound.playGlassClink(); state.drinkRaised = 1.0; }
}

function completeMission() {
  state.screen = "complete";
  setActionPrompt("");
  subtitleBoxEl.classList.remove("show");
  sound.playMissionPassed();
  missionPassedEl.classList.add("show");
  updateTouchVisibility();
}

function startFreeRoam() {
  missionPassedEl.classList.remove("show");
  flashFade(() => {
    state.screen = "playing";
    state.act = 5;
    state.subPhase = "freeroam";
    state.injured = false;
    state.gustStrength = 0.18;

    scene.background = exteriorBg.clone();
    scene.fog = exteriorFog;
    hemiLight.intensity = 0.72;
    moonLight.intensity = 0.92;
    world.doorRing.visible = true;

    state.pos.set(-20, 0, 245);
    state.yaw = Math.PI;
    state.camYaw = 0;
    state.camPitch = 0.22;
    state.camDist = 6.2;
    camera.position.set(-20, 3.2, 251);
    camera.lookAt(-20, 1.45, 245);

    nicholas.root.position.copy(state.pos);
    heroNun.root.visible = true;
    heroNun.root.position.set(-18.8, 0, 245);

    sound.setMode("street");
    actTagEl.textContent = "FREE ROAM — 1917 TORONTO";
    objectiveEl.textContent = "Explore Parliament St, Cabbagetown, Rosedale, Eastern Ave & Bloor Viaduct.";
    statusPillEl.textContent = "1917 TORONTO — OPEN WORLD";
    statusPillEl.className = "status-pill";
    btnMobileBoost.textContent = "SPRINT";
    updateTouchVisibility();
    showBanner("FREE ROAM: 1917 TORONTO", "Explore Cabbagetown, Rosedale, Parliament St & the Viaduct");
  });
}

// =========================================================================
// HELPERS
// =========================================================================
function getMoveInput() {
  let ix = 0, iz = 0;
  if (keys["KeyW"] || keys["ArrowUp"]) iz -= 1;
  if (keys["KeyS"] || keys["ArrowDown"]) iz += 1;
  if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
  if (joy.active) { ix += joy.dx; iz += joy.dy; }
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  return { ix, iz };
}

function resolveWorldCollisions(nextX, nextZ) {
  let x = Math.max(-108, Math.min(15, nextX));
  let z = Math.max(-88, Math.min(258.5, nextZ));
  const r = 0.55;
  for (const b of world.colliders) {
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
      const penL = Math.abs((x + r) - b.minX);
      const penR = Math.abs(b.maxX - (x - r));
      const penT = Math.abs((z + r) - b.minZ);
      const penB = Math.abs(b.maxZ - (z - r));
      const m = Math.min(penL, penR, penT, penB);
      if (m === penL) x = b.minX - r;
      else if (m === penR) x = b.maxX + r;
      else if (m === penT) z = b.minZ - r;
      else z = b.maxZ + r;
    }
  }
  return { x, z };
}

function updateRopeVisual(targetPos) {
  const start = ropeAnchor;
  const end = new THREE.Vector3(targetPos.x, targetPos.y + 1.42, targetPos.z);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  ropeMesh.position.copy(mid);
  ropeMesh.scale.set(1, start.distanceTo(end), 1);
  ropeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
}

// =========================================================================
// MAIN UPDATE LOOP
// =========================================================================
let lastTime = performance.now();

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.screen === "paused") {
    renderer.render(scene, camera);
    return;
  }

  state.t += dt;
  const t = state.t;

  if (state.painFlash > 0) {
    state.painFlash = Math.max(0, state.painFlash - dt * 0.85);
    painVignetteEl.style.opacity = String(state.painFlash * 0.85);
  }
  if (state.painSpasm > 0) {
    state.painSpasm = Math.max(0, state.painSpasm - dt * 1.4);
  }
  if (state.cameraShake > 0) {
    state.cameraShake = Math.max(0, state.cameraShake - dt * 1.1);
  }

  // Title screen panoramic sweep over incomplete Bloor Viaduct & Don Valley
  if (state.screen === "title") {
    world.updateWorld(dt, t, 0.32, null, false);
    nicholas.root.position.set(50, -11.5, 6.2);
    nicholas.setPose("rope", t, 0, false);
    updateRopeVisual(nicholas.root.position);
    heroNun.root.position.set(42, 0.1, 2.5);
    heroNun.setPose("lost", t, 0.2);

    const a = t * 0.14;
    camera.position.set(50 + Math.cos(a) * 32, 10 + Math.sin(t * 0.28) * 3.5, 26 + Math.sin(a) * 16);
    camera.lookAt(48, -3, 0);
    renderer.render(scene, camera);
    return;
  }

  if (keys["KeyQ"] || keys["KeyJ"]) state.camYaw += dt * 1.7;
  if (keys["KeyL"]) state.camYaw -= dt * 1.7;

  state.phaseTime += dt;
  const { ix, iz } = getMoveInput();
  const boostHeld = !!(keys["Space"] || keys["ShiftLeft"] || keys["ShiftRight"] || mobileBoostHeld);
  const didAction = actionQueued;
  actionQueued = false;

  const activeRemarks = world.updateWorld(
    dt,
    t,
    state.gustStrength,
    state.act >= 3 && state.act !== 4 ? state.pos : null,
    state.act === 3 && state.injured
  );

  let waypoint = null;

  // -----------------------------------------------------------------------
  // ACT 1: 16-SECOND CHOREOGRAPHED PANORAMIC OPENING SEQUENCE
  // -----------------------------------------------------------------------
  if (state.act === 1) {
    const pt = state.phaseTime;
    if (pt > 3.0) skipBtn.classList.add("show");

    // Nicholas hangs on his rope far below the bridge arch
    state.ropeAngleX = Math.sin(t * 0.9) * 0.10;
    state.ropeAngleZ = 0.14 + Math.cos(t * 1.1) * 0.08 + state.gustStrength * 0.12;
    state.pos.set(
      ropeAnchor.x + Math.sin(state.ropeAngleX) * state.ropeLen,
      ropeAnchor.y - Math.cos(state.ropeAngleX) * Math.cos(state.ropeAngleZ) * state.ropeLen,
      ropeAnchor.z + Math.sin(state.ropeAngleZ) * state.ropeLen
    );
    nicholas.root.position.copy(state.pos);
    nicholas.root.rotation.y = 0.25;
    nicholas.setPose("rope", t, 0, false);
    updateRopeVisual(state.pos);

    // Shot 1 (0 - 4.5s): Wide Panoramic Crane Sweep over 1917 Toronto & Incomplete Viaduct
    if (pt < 4.5) {
      const u = pt / 4.5;
      const camPos = new THREE.Vector3(-18 + u * 52, 26 - u * 11, 52 - u * 24);
      const look = new THREE.Vector3(46 + u * 8, -4 + u * 3, 0);
      camera.position.lerp(camPos, Math.min(1, dt * 4));
      camera.lookAt(look);

      heroNun.root.position.x = 35 + pt * 1.3;
      heroNun.setPose("lost", t, 1.3);
      otherNuns.forEach((n, i) => {
        n.root.position.x = 29 + i * 2.1 + pt * 1.15;
        n.setPose("lost", t + i * 0.6, 1.15);
      });
    }
    // Shot 2 (4.5 - 9.5s): Close Glide onto the Lost Nuns walking onto the unfinished deck
    else if (pt < 9.5) {
      if (!state.act1Beats.has(2)) {
        state.act1Beats.add(2);
        showSubtitle(
          "SISTER ON BRIDGE",
          "Wait—where is Bloor Street? There are no railings ahead... We've missed our turn in the dark—this bridge isn't finished!",
          4800
        );
      }
      const u = (pt - 4.5) / 5.0;
      const walkX = 41 + u * 7.8;
      heroNun.root.position.set(walkX, 0.1, 2.8 + u * 2.6);
      heroNun.root.rotation.y = Math.PI / 2 - u * 0.35;
      heroNun.setPose("lost", t, 1.5);
      otherNuns.forEach((n, i) => {
        n.root.position.set(34 + i * 2.1 + u * 6.5, 0.1, -1.2 + (i % 2) * 2.4 + u * 1.2);
        n.setPose("lost", t + i * 0.7, 1.2);
      });

      const camPos = new THREE.Vector3(walkX + 6.5, 2.6, 9.8);
      camera.position.lerp(camPos, Math.min(1, dt * 3.5));
      camera.lookAt(walkX - 1.5, 1.4, 2.5);
      state.gustStrength = 0.35 + u * 0.25;
      sound.setGust(state.gustStrength);
    }
    // Shot 3 (9.5 - 12.6s): Dramatic Tilt Down to Nicholas Temelcoff on his rope beneath the arch
    else if (pt < 12.6) {
      if (!state.act1Beats.has(3)) {
        state.act1Beats.add(3);
        showSubtitle(
          "NARRATOR",
          "Forty feet below the open girders hangs Nicholas Temelcoff—a daring Macedonian laborer swinging by lantern light above the Don River.",
          3200
        );
      }
      const u = (pt - 9.5) / 3.1;
      const camPos = new THREE.Vector3(58 - u * 4, -2.5 - u * 5.8, 16.5);
      camera.position.lerp(camPos, Math.min(1, dt * 3.8));
      camera.lookAt(state.pos.x, state.pos.y + 1.2, state.pos.z);

      heroNun.root.position.set(49.2, 0.1, 5.5);
      heroNun.setPose("lost", t, 0.5);
      state.gustStrength = 0.65 + u * 0.25;
      sound.setGust(state.gustStrength);
    }
    // Shot 4 (12.6 - 16.0s): THE VIOLENT GUST & FALL!
    else {
      if (!state.act1Beats.has(4)) {
        state.act1Beats.add(4);
        state.gustStrength = 1.0;
        state.cameraShake = 0.55;
        sound.setGust(1.0);
        sound.playGustSurge();
        showBanner("A VIOLENT GUST OF WIND!", "She's blown off the unfinished viaduct!", 3200);
        showSubtitle(
          "THE NUN",
          "Lord help me—THE WIND!!",
          3000
        );
      }
      const u = Math.min(1, (pt - 12.6) / 3.2);
      // Blow the nun bodily off the south edge of the bridge into the dark Don Valley!
      heroNun.root.position.set(49.5 + u * 1.1, 0.1 + Math.sin(u * Math.PI * 0.7) * 1.2 - u * u * 3.5, 5.6 + u * 3.2);
      heroNun.setPose("falling", t, 0);

      // Other 4 nuns recoil & reach out in horror
      otherNuns.forEach((n, i) => {
        n.root.position.set(44 + i * 2.1, 0.1, 4.9);
        n.root.rotation.y = 0;
        n.setPose("horror", t + i * 0.5, 0);
      });

      const shakeX = (Math.random() - 0.5) * state.cameraShake;
      const shakeY = (Math.random() - 0.5) * state.cameraShake;
      const camPos = new THREE.Vector3(56 + shakeX, 3.2 - u * 6.0 + shakeY, 17.5);
      camera.position.lerp(camPos, Math.min(1, dt * 5));
      camera.lookAt(heroNun.root.position.x, heroNun.root.position.y + 0.8, heroNun.root.position.z);

      if (pt >= 15.8) {
        startAct2();
      }
    }
  }

  // -----------------------------------------------------------------------
  // ACT 2: THE MID-AIR ROPE RESCUE
  // -----------------------------------------------------------------------
  else if (state.act === 2) {
    const lunge = boostHeld ? 1.65 : 1.0;
    const heaviness = state.injured ? 0.86 : 1.0;
    const windGustZ = (0.38 + Math.sin(t * 3.8) * 0.28) * state.gustStrength;

    state.ropeVelX += (-1.9 * state.ropeAngleX + ix * 3.8 * lunge * heaviness) * dt;
    state.ropeVelZ += (-1.9 * state.ropeAngleZ + iz * 3.4 * lunge * heaviness + windGustZ) * dt;
    state.ropeVelX *= Math.pow(0.94, dt * 60);
    state.ropeVelZ *= Math.pow(0.94, dt * 60);

    const minAx = state.subPhase === "act2_haul" ? -1.32 : -1.0;
    state.ropeAngleX = Math.max(minAx, Math.min(1.0, state.ropeAngleX + state.ropeVelX * dt));
    state.ropeAngleZ = Math.max(-0.85, Math.min(1.05, state.ropeAngleZ + state.ropeVelZ * dt));

    const targetLen = state.subPhase === "act2_haul" && state.ropeAngleX < -0.5 ? 16.8 : 12.2;
    state.ropeLen += (targetLen - state.ropeLen) * Math.min(1, dt * 2.5);

    state.pos.set(
      ropeAnchor.x + Math.sin(state.ropeAngleX) * state.ropeLen,
      ropeAnchor.y - Math.cos(state.ropeAngleX) * Math.cos(state.ropeAngleZ) * state.ropeLen,
      ropeAnchor.z + Math.sin(state.ropeAngleZ) * state.ropeLen
    );
    nicholas.root.position.copy(state.pos);
    nicholas.root.rotation.y = Math.atan2(state.ropeVelX, state.ropeVelZ + 0.4);
    nicholas.setPose("rope", t, 0, state.injured);
    updateRopeVisual(state.pos);

    if (state.subPhase === "act2_catch") {
      state.nunVel.y -= 1.35 * dt;
      state.nunVel.y = Math.max(-3.6, state.nunVel.y);
      state.nunVel.z += Math.sin(t * 2.6) * 0.4 * dt;
      state.nunPos.addScaledVector(state.nunVel, dt);
      heroNun.root.position.copy(state.nunPos);
      heroNun.setPose("falling", t, 0);

      otherNuns.forEach((n, i) => n.setPose("horror", t + i * 0.4, 0));

      nunHalo.position.set(state.nunPos.x, state.nunPos.y + 0.9, state.nunPos.z);
      nunHalo.lookAt(camera.position);
      const s = 1 + Math.sin(t * 8) * 0.12;
      nunHalo.scale.set(s, s, 1);

      waypoint = { x: state.nunPos.x, z: state.nunPos.z };

      const distToNun = state.pos.distanceTo(state.nunPos);
      if (distToNun < 3.5 || (didAction && distToNun < 5.4)) {
        triggerCatchSuccess();
      } else if (state.nunPos.y < -25) {
        showBanner("THE WIND TOOK HER!", "Try again — swing out to meet her!");
        startAct2();
      }
    } else if (state.subPhase === "act2_haul") {
      heroNun.root.position.set(state.pos.x - 0.30, state.pos.y - 0.12, state.pos.z + 0.30);
      heroNun.root.rotation.y = nicholas.root.rotation.y + Math.PI;
      heroNun.setPose("clinging", t, 0);

      if (Math.floor(state.phaseTime * 1.1) > Math.floor((state.phaseTime - dt) * 1.1)) {
        state.painFlash = Math.max(state.painFlash, 0.25);
      }

      otherNuns.forEach((n, i) => {
        if (state.phaseTime < 3.5) {
          n.setPose("horror", t + i, 0);
        } else {
          n.root.position.x -= dt * 2.2;
          n.root.rotation.y = -Math.PI / 2;
          n.setPose("walk", t + i, 2.2);
        }
      });

      const scaffoldCenter = new THREE.Vector3(33, -10.5, 5.5);
      waypoint = { x: scaffoldCenter.x, z: scaffoldCenter.z };

      const distToScaffold = Math.hypot(state.pos.x - scaffoldCenter.x, state.pos.z - scaffoldCenter.z);
      if (distToScaffold < 7.2 || (didAction && distToScaffold < 10.5)) {
        state.subPhase = "act2_saved";
        state.phaseTime = 0;
        world.rescueRing.visible = false;
        setActionPrompt("");
        showBanner("SAFE ON THE SCAFFOLDING", "Above, the others believe she fell to her death...");
        showSubtitle(
          "NARRATOR",
          "He hauls her onto the timber catwalk beneath the arch. Above in the roaring dark, the other nuns see only mist and hurry away, believing she is gone.",
          4500
        );
        setTimeout(() => { if (state.act === 2) startAct3(); }, 3200);
      }
    } else if (state.subPhase === "act2_saved") {
      state.pos.set(34, -10.2, 5.5);
      nicholas.root.position.copy(state.pos);
      nicholas.setPose("walk", t, 0, true);
      heroNun.root.position.set(35.1, -10.2, 5.5);
      heroNun.root.rotation.y = -Math.PI / 2;
      heroNun.setPose("supporting", t, 0);
      ropeMesh.visible = false;
    }

    const focus = state.subPhase === "act2_catch" ? state.pos.clone().lerp(state.nunPos, 0.35) : state.pos.clone();
    const shakeX = (Math.random() - 0.5) * state.cameraShake;
    const shakeY = (Math.random() - 0.5) * state.cameraShake;
    const desiredCam = new THREE.Vector3(
      focus.x + Math.sin(state.camYaw) * 14.5 + shakeX,
      Math.max(-16, focus.y + 4.0 + shakeY),
      focus.z + Math.cos(state.camYaw) * 14.5
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 5));
    camera.lookAt(focus.x, focus.y + 1.1, focus.z);
  }

  // -----------------------------------------------------------------------
  // ACT 3 (DRAMATIC PARLIAMENT ST WALK + BYSTANDERS + 8-BEAT DIALOGUE) & FREE ROAM
  // -----------------------------------------------------------------------
  else if (state.act === 3 || state.act === 5) {
    const moveMag = Math.hypot(ix, iz);
    const baseSpeed = state.injured ? (boostHeld ? 7.4 : 4.6) : (boostHeld ? 9.2 : 5.6);

    if (moveMag > 0.05) {
      const fwdX = -Math.sin(state.camYaw);
      const fwdZ = -Math.cos(state.camYaw);
      const rightX = Math.cos(state.camYaw);
      const rightZ = -Math.sin(state.camYaw);

      const moveX = fwdX * (-iz) + rightX * ix;
      const moveZ = fwdZ * (-iz) + rightZ * ix;
      const mLen = Math.hypot(moveX, moveZ) || 1;
      const nx = moveX / mLen;
      const nz = moveZ / mLen;

      const resolved = resolveWorldCollisions(
        state.pos.x + nx * baseSpeed * moveMag * dt,
        state.pos.z + nz * baseSpeed * moveMag * dt
      );
      state.pos.x = resolved.x;
      state.pos.z = resolved.z;

      const targetYaw = Math.atan2(nx, nz);
      let diff = targetYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * Math.min(1, dt * 9);

      state.stepTimer += dt * (boostHeld ? 2.4 : 1.7);
      if (state.stepTimer > 0.65) {
        state.stepTimer = 0;
        sound.playStep(state.injured);
      }
    }

    // Periodic dislocated-shoulder pain spasms in Act 3
    if (state.act === 3 && state.injured && state.phaseTime > state.nextSpasmTime) {
      state.nextSpasmTime = state.phaseTime + 8.5 + Math.random() * 3;
      state.painSpasm = 1.0;
      state.painFlash = 0.38;
      state.cameraShake = 0.16;
      sound.playPainGroan();
    }

    nicholas.root.position.copy(state.pos);
    nicholas.root.rotation.y = state.yaw;
    nicholas.setPose("walk", t, moveMag * baseSpeed, state.injured, state.painSpasm);

    const sideOffset = new THREE.Vector3(Math.cos(state.yaw) * 0.92, 0, -Math.sin(state.yaw) * 0.92);
    const targetNunPos = state.pos.clone().add(sideOffset);
    heroNun.root.position.lerp(targetNunPos, Math.min(1, dt * 5.6));
    heroNun.root.rotation.y = state.yaw;
    heroNun.setPose(state.injured ? "supporting" : "walk", t, moveMag * baseSpeed);

    if (state.pos.z < -12) statusPillEl.textContent = "ROSEDALE — EDWARDIAN MANSIONS";
    else if (state.pos.z > 235) statusPillEl.textContent = "EASTERN AVE — OHRIDA LAKE";
    else if (state.pos.z > 24 && Math.abs(state.pos.x + 20) > 15) statusPillEl.textContent = "CABBAGETOWN — BAY & GABLE";
    else if (state.pos.z > 18) statusPillEl.textContent = state.injured ? "PARLIAMENT ST — INJURED" : "PARLIAMENT STREET";
    else statusPillEl.textContent = "BLOOR ST & PARLIAMENT";

    if (state.act === 3) {
      waypoint = { x: -20, z: 257.4 };

      // Trigger all 8 dramatic back-and-forth exchanges along Parliament Street
      for (let i = 0; i < act3DialogueBeats.length; i++) {
        if (state.pos.z >= act3DialogueBeats[i].z && !state.act3BeatsTriggered.has(i)) {
          state.act3BeatsTriggered.add(i);
          showSubtitle(act3DialogueBeats[i].speaker, act3DialogueBeats[i].text, 6200);
        }
      }

      const distDoor = Math.hypot(state.pos.x - (-20), state.pos.z - 257.4);
      if (distDoor < 5.5) {
        setActionPrompt("[E] ENTER OHRIDA LAKE RESTAURANT");
        if (didAction || distDoor < 2.2) startAct4();
      } else {
        setActionPrompt("");
      }
    } else {
      const distDoor = Math.hypot(state.pos.x - (-20), state.pos.z - 257.4);
      if (distDoor < 4.5) {
        setActionPrompt("[E] VISIT OHRIDA LAKE");
        if (didAction) startAct4();
      } else {
        setActionPrompt("");
      }
    }

    const shakeX = (Math.random() - 0.5) * state.cameraShake;
    const shakeY = (Math.random() - 0.5) * state.cameraShake;
    const camOffX = Math.sin(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
    const camOffY = Math.sin(state.camPitch) * state.camDist + 1.65;
    const camOffZ = Math.cos(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
    const desiredCam = new THREE.Vector3(
      state.pos.x + camOffX + shakeX,
      Math.max(1.2, state.pos.y + camOffY + shakeY),
      state.pos.z + camOffZ
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 7));
    camera.lookAt(state.pos.x, state.pos.y + 1.42, state.pos.z);

    // Render 3D-projected floating street remarks above reacting bystanders!
    renderBystanderBubbles(activeRemarks);
  }

  // -----------------------------------------------------------------------
  // ACT 4: THE DARK MACEDONIAN RESTAURANT (OHRIDA LAKE)
  // -----------------------------------------------------------------------
  else if (state.act === 4) {
    nicholas.setPose("seated", t, 0, true);
    heroNun.setPose("seated", t, 0);

    if (state.drinkRaised > 0) {
      state.drinkRaised = Math.max(0, state.drinkRaised - dt * 0.45);
      const lift = Math.sin(state.drinkRaised * Math.PI) * 0.28;
      world.glassNicholas.position.y = 0.93 + lift;
      world.glassNun.position.y = 0.93 + lift;
    } else {
      world.glassNicholas.position.y = 0.93;
      world.glassNun.position.y = 0.93;
    }

    if (didAction) {
      state.act4Step++;
      applyAct4Beat(state.act4Step);
    }

    const orig = world.interiorOrigin;
    const orbit = state.camYaw + Math.sin(t * 0.22) * 0.16;
    const desiredCam = new THREE.Vector3(
      orig.x + Math.sin(orbit) * state.camDist,
      1.68 + Math.sin(t * 0.35) * 0.06,
      orig.z + Math.cos(orbit) * state.camDist
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 3));
    camera.lookAt(orig.x, 1.15, orig.z);
  }

  minimap.render(
    state.pos,
    state.yaw,
    heroNun.root.visible ? heroNun.root.position : null,
    waypoint,
    world.vehicles,
    state.act,
    t
  );

  renderer.render(scene, camera);
}

requestAnimationFrame(tick);

// =========================================================================
// BUTTONS, RESIZE & VERIFICATION HOOK
// =========================================================================
document.getElementById("btn-start").addEventListener("click", startMission);
document.getElementById("btn-freeroam").addEventListener("click", startFreeRoam);
document.getElementById("btn-replay").addEventListener("click", startMission);
document.getElementById("btn-resume").addEventListener("click", () => togglePause(false));
document.getElementById("btn-restart").addEventListener("click", () => { togglePause(false); startMission(); });
muteBtn.addEventListener("click", () => { sound.unlock(); const m = sound.toggleMute(); muteBtn.textContent = m ? "🔇" : "🔊"; });
pauseBtn.addEventListener("click", () => {
  if (state.screen === "playing") togglePause(true);
  else if (state.screen === "paused") togglePause(false);
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateTouchVisibility();
});

window.__GAME__ = {
  state,
  startMission,
  startAct1,
  startAct2,
  triggerCatchSuccess,
  startAct3,
  startAct4,
  completeMission,
  startFreeRoam,
  setAct1Time: (pt) => { state.phaseTime = pt; },
  advanceAct4: () => { state.act4Step++; applyAct4Beat(state.act4Step); },
  teleport: (x, z) => {
    state.pos.set(x, 0, z);
    nicholas.root.position.set(x, 0, z);
    heroNun.root.position.set(x + 0.92, 0, z);
    camera.position.set(x + Math.sin(state.camYaw) * state.camDist, 3.0, z + Math.cos(state.camYaw) * state.camDist);
    camera.lookAt(x, 1.42, z);
  }
};
