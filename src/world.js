import * as THREE from "three";
import { createModelT, createHorseCart, createPedestrian, createSeatedPatron } from "./characters.js";

// =========================================================================
// PROCEDURAL PBR TEXTURES (DIFFUSE + BUMP + ROUGHNESS — ZERO EXTERNAL FILES)
// =========================================================================
function makeWetCobbleMaps() {
  const cDiff = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  const cRough = document.createElement("canvas");
  cDiff.width = cBump.width = cRough.width = 256;
  cDiff.height = cBump.height = cRough.height = 256;
  const dCtx = cDiff.getContext("2d");
  const bCtx = cBump.getContext("2d");
  const rCtx = cRough.getContext("2d");

  dCtx.fillStyle = "#181a1f"; dCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#101010"; bCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = "#404040"; rCtx.fillRect(0, 0, 256, 256); // Wet glossy mortar!

  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * 16;
    for (let col = -1; col < 10; col++) {
      const h = (row * 37 + col * 73) & 255;
      const shade = 34 + (h % 26);
      const wet = (h % 5 === 0);
      dCtx.fillStyle = "rgb(" + (shade + 6) + "," + (shade + 5) + "," + (shade + 9) + ")";
      dCtx.fillRect(col * 32 + offset + 2, row * 16 + 2, 28, 12);

      const bh = 165 + (h % 75);
      bCtx.fillStyle = "rgb(" + bh + "," + bh + "," + bh + ")";
      bCtx.fillRect(col * 32 + offset + 3, row * 16 + 3, 26, 10);

      const rh = wet ? 48 : 135 + (h % 45);
      rCtx.fillStyle = "rgb(" + rh + "," + rh + "," + rh + ")";
      rCtx.fillRect(col * 32 + offset + 2, row * 16 + 2, 28, 12);
    }
  }
  const map = new THREE.CanvasTexture(cDiff);
  const bumpMap = new THREE.CanvasTexture(cBump);
  const roughnessMap = new THREE.CanvasTexture(cRough);
  [map, bumpMap, roughnessMap].forEach((tx) => {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(4, 38);
  });
  return { map, bumpMap, roughnessMap };
}

function makeBrickMaps(baseR, baseG, baseB) {
  const cDiff = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  cDiff.width = cBump.width = 256;
  cDiff.height = cBump.height = 256;
  const dCtx = cDiff.getContext("2d");
  const bCtx = cBump.getContext("2d");

  dCtx.fillStyle = "#36302b"; dCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#222222"; bCtx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 24; r++) {
    const off = (r % 2) * 16;
    for (let k = -1; k < 9; k++) {
      const n = ((r * 29 + k * 53) & 31) - 16;
      const rr = Math.max(20, Math.min(220, baseR + n));
      const gg = Math.max(15, Math.min(200, baseG + Math.round(n * 0.6)));
      const bb = Math.max(15, Math.min(200, baseB + Math.round(n * 0.5)));
      dCtx.fillStyle = "rgb(" + rr + "," + gg + "," + bb + ")";
      dCtx.fillRect(k * 32 + off + 2, r * 11 + 2, 29, 8);
      bCtx.fillStyle = "rgb(" + (190 + n) + "," + (190 + n) + "," + (190 + n) + ")";
      bCtx.fillRect(k * 32 + off + 2, r * 11 + 2, 29, 8);
    }
  }
  const map = new THREE.CanvasTexture(cDiff);
  const bumpMap = new THREE.CanvasTexture(cBump);
  [map, bumpMap].forEach((tx) => {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(2, 2);
  });
  return { map, bumpMap };
}

function makeRivetedSteelMaps() {
  const cDiff = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  cDiff.width = cBump.width = 128;
  cDiff.height = cBump.height = 128;
  const dCtx = cDiff.getContext("2d");
  const bCtx = cBump.getContext("2d");

  dCtx.fillStyle = "#2b3139"; dCtx.fillRect(0, 0, 128, 128);
  bCtx.fillStyle = "#707070"; bCtx.fillRect(0, 0, 128, 128);

  // Plate seams & rivets
  dCtx.strokeStyle = "#1b1f25"; dCtx.lineWidth = 3;
  dCtx.strokeRect(2, 2, 124, 124);
  bCtx.strokeStyle = "#202020"; bCtx.lineWidth = 3;
  bCtx.strokeRect(2, 2, 124, 124);

  for (let i = 14; i < 120; i += 20) {
    [[i, 10], [i, 118], [10, i], [118, i]].forEach(([rx, ry]) => {
      dCtx.fillStyle = "#3f4752";
      dCtx.beginPath(); dCtx.arc(rx, ry, 3, 0, Math.PI * 2); dCtx.fill();
      bCtx.fillStyle = "#eeeeee";
      bCtx.beginPath(); bCtx.arc(rx, ry, 3.2, 0, Math.PI * 2); bCtx.fill();
    });
  }
  const map = new THREE.CanvasTexture(cDiff);
  const bumpMap = new THREE.CanvasTexture(cBump);
  [map, bumpMap].forEach((tx) => {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(3, 1);
  });
  return { map, bumpMap };
}

function makeTimberMaps(baseHex = "#5d4026") {
  const cDiff = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  cDiff.width = cBump.width = 256;
  cDiff.height = cBump.height = 256;
  const dCtx = cDiff.getContext("2d");
  const bCtx = cBump.getContext("2d");

  dCtx.fillStyle = baseHex; dCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = "#909090"; bCtx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    dCtx.fillStyle = "rgba(0,0,0,0.32)"; dCtx.fillRect(0, y, 256, 2);
    bCtx.fillStyle = "#181818"; bCtx.fillRect(0, y, 256, 3);
    for (let g = 0; g < 6; g++) {
      dCtx.fillStyle = g % 2 === 0 ? "rgba(255,220,180,0.06)" : "rgba(0,0,0,0.09)";
      dCtx.fillRect(0, y + 4 + g * 4, 256, 2);
    }
  }
  const map = new THREE.CanvasTexture(cDiff);
  const bumpMap = new THREE.CanvasTexture(cBump);
  [map, bumpMap].forEach((tx) => {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(3, 3);
  });
  return { map, bumpMap };
}

function makeSignTexture(text, bg = "#181410", fg = "#ecc878") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.fillStyle = fg;
  ctx.font = "bold 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 48);
  return new THREE.CanvasTexture(c);
}

const BYSTANDER_REMARKS = [
  "Good Lord, look at his shoulder!",
  "What happened to that man?!",
  "Sister, get him to St. Michael's!",
  "Another laborer off the Bloor bridge...",
  "Careful—he can barely stand!",
  "My God, his arm's hanging loose!"
];

export function buildTorontoWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const colliders = [];
  const swayingLanterns = [];
  const vehicles = [];
  const pedestrians = [];
  const windStreaks = [];

  // PBR Materials
  const cobble = makeWetCobbleMaps();
  const roadMat = new THREE.MeshStandardMaterial({
    map: cobble.map,
    bumpMap: cobble.bumpMap,
    bumpScale: 0.08,
    roughnessMap: cobble.roughnessMap,
    roughness: 0.65,
    metalness: 0.14
  });

  const redBrick = makeBrickMaps(116, 54, 42);
  const redBrickMat = new THREE.MeshStandardMaterial({
    map: redBrick.map,
    bumpMap: redBrick.bumpMap,
    bumpScale: 0.09,
    roughness: 0.86
  });

  const buffBrick = makeBrickMaps(138, 106, 72);
  const buffBrickMat = new THREE.MeshStandardMaterial({
    map: buffBrick.map,
    bumpMap: buffBrick.bumpMap,
    bumpScale: 0.09,
    roughness: 0.86
  });

  const steelMaps = makeRivetedSteelMaps();
  const steelMat = new THREE.MeshStandardMaterial({
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.08,
    roughness: 0.46,
    metalness: 0.72
  });

  const timberMaps = makeTimberMaps("#614328");
  const timberMat = new THREE.MeshStandardMaterial({
    map: timberMaps.map,
    bumpMap: timberMaps.bumpMap,
    bumpScale: 0.07,
    roughness: 0.88
  });

  const darkWoodMaps = makeTimberMaps("#2d1d12");
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWoodMaps.map,
    bumpMap: darkWoodMaps.bumpMap,
    bumpScale: 0.06,
    roughness: 0.78
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x4b4844, roughness: 0.75, metalness: 0.08 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x19251b, roughness: 0.95 });
  const ravineMat = new THREE.MeshStandardMaterial({ color: 0x141e17, roughness: 0.96 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x67645e, roughness: 0.9 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.76 });
  const warmWinMat = new THREE.MeshBasicMaterial({ color: 0xffd17a });
  const dimWinMat = new THREE.MeshBasicMaterial({ color: 0x4d3c23 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.52, metalness: 0.75 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.25, metalness: 0.9 });
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd67d });

  // Soft volumetric amber lamp cone material
  const lampConeMat = new THREE.MeshBasicMaterial({
    color: 0xffb858,
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // =========================================================================
  // 1. GROUND TERRAIN (West of Don Valley + Ravine + Don River)
  // =========================================================================
  const mainGround = new THREE.Mesh(new THREE.PlaneGeometry(165, 420), grassMat);
  mainGround.rotation.x = -Math.PI / 2;
  mainGround.position.set(-64, -0.06, 90);
  mainGround.receiveShadow = true;
  worldGroup.add(mainGround);

  const ravineFloor = new THREE.Mesh(new THREE.PlaneGeometry(175, 240), ravineMat);
  ravineFloor.rotation.x = -Math.PI / 2;
  ravineFloor.position.set(95, -36, 0);
  worldGroup.add(ravineFloor);

  const riverMat = new THREE.MeshStandardMaterial({ color: 0x0e1a28, roughness: 0.18, metalness: 0.62 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(24, 240), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(92, -35.5, 0);
  river.rotation.z = 0.12;
  worldGroup.add(river);

  const westSlope = new THREE.Mesh(new THREE.BoxGeometry(36, 40, 240), ravineMat);
  westSlope.position.set(16, -20, 0);
  westSlope.rotation.z = 0.42;
  worldGroup.add(westSlope);

  const eastSlope = new THREE.Mesh(new THREE.BoxGeometry(44, 42, 240), ravineMat);
  eastSlope.position.set(170, -18, 0);
  eastSlope.rotation.z = -0.35;
  worldGroup.add(eastSlope);

  const mistMat = new THREE.MeshBasicMaterial({ color: 0x263448, transparent: true, opacity: 0.25, depthWrite: false });
  [-24, -18.5].forEach((my) => {
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(165, 180), mistMat);
    mist.rotation.x = -Math.PI / 2;
    mist.position.set(90, my, 0);
    worldGroup.add(mist);
  });

  // =========================================================================
  // 2. ROADS: BLOOR ST, PARLIAMENT ST (WET COBBLE + TRACKS), EASTERN AVE
  // =========================================================================
  const bloorRoad = new THREE.Mesh(new THREE.PlaneGeometry(132, 14), roadMat);
  bloorRoad.rotation.x = -Math.PI / 2;
  bloorRoad.position.set(-50, 0.01, 0);
  bloorRoad.receiveShadow = true;
  worldGroup.add(bloorRoad);

  const parlRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 270), roadMat);
  parlRoad.rotation.x = -Math.PI / 2;
  parlRoad.position.set(-20, 0.02, 125);
  parlRoad.receiveShadow = true;
  worldGroup.add(parlRoad);

  [-21.7, -20.5, -19.5, -18.3].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 255), railMat);
    rail.position.set(rx, 0.035, 125);
    worldGroup.add(rail);
  });

  [-29, -11].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 245), sidewalkMat);
    sw.position.set(sx, 0.08, 130);
    sw.receiveShadow = true;
    worldGroup.add(sw);
  });

  [82, 148, 206].forEach((cz) => {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(110, 10), roadMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(-20, 0.015, cz);
    worldGroup.add(cross);
  });

  const easternRoad = new THREE.Mesh(new THREE.PlaneGeometry(165, 13), roadMat);
  easternRoad.rotation.x = -Math.PI / 2;
  easternRoad.position.set(-25, 0.025, 250);
  easternRoad.receiveShadow = true;
  worldGroup.add(easternRoad);

  const rosedaleAve = new THREE.Mesh(new THREE.PlaneGeometry(110, 9), roadMat);
  rosedaleAve.rotation.x = -Math.PI / 2;
  rosedaleAve.position.set(-48, 0.015, -48);
  worldGroup.add(rosedaleAve);
  const rosedaleConn = new THREE.Mesh(new THREE.PlaneGeometry(9, 52), roadMat);
  rosedaleConn.rotation.x = -Math.PI / 2;
  rosedaleConn.position.set(-20, 0.015, -24);
  worldGroup.add(rosedaleConn);

  // =========================================================================
  // 3. INCOMPLETE BLOOR VIADUCT (PRINCE EDWARD VIADUCT, 1917 CONSTRUCTION)
  // =========================================================================
  const viaductGroup = new THREE.Group();
  worldGroup.add(viaductGroup);

  const pierXs = [26, 72, 118, 156];
  pierXs.forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6.5, 40, 15.5), concreteMat);
    pier.position.set(px, -20, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    viaductGroup.add(pier);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.4, 17), concreteMat);
    cap.position.set(px, -1.2, 0);
    viaductGroup.add(cap);
  });

  function buildSteelArch(xStart, xEnd) {
    const span = xEnd - xStart;
    const segs = 16;
    [-5.2, -1.8, 1.8, 5.2].forEach((zOff) => {
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const ax0 = xStart + t0 * span;
        const ax1 = xStart + t1 * span;
        const ay0 = -18 + Math.sin(t0 * Math.PI) * 16.5;
        const ay1 = -18 + Math.sin(t1 * Math.PI) * 16.5;
        const dx = ax1 - ax0;
        const dy = ay1 - ay0;
        const len = Math.hypot(dx, dy);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 0.88, 0.65), steelMat);
        rib.position.set((ax0 + ax1) / 2, (ay0 + ay1) / 2, zOff);
        rib.rotation.z = Math.atan2(dy, dx);
        viaductGroup.add(rib);

        if (i % 2 === 1 && Math.abs(zOff) > 3) {
          const colH = Math.max(1.5, -0.5 - ay0);
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, colH, 0.45), steelMat);
          col.position.set(ax0, ay0 + colH / 2, zOff);
          viaductGroup.add(col);
        }
      }
    });
  }
  buildSteelArch(29, 69);
  buildSteelArch(75, 115);
  buildSteelArch(121, 153);

  [-6.2, -2.2, 2.2, 6.2].forEach((gz) => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(148, 1.15, 0.58), steelMat);
    girder.position.set(88, -0.55, gz);
    viaductGroup.add(girder);
  });

  const westDeck = new THREE.Mesh(new THREE.BoxGeometry(58, 0.35, 13.5), timberMat);
  westDeck.position.set(44, -0.1, 0);
  westDeck.receiveShadow = true;
  viaductGroup.add(westDeck);

  for (let px = 76; px < 146; px += 5.5) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 11), timberMat);
    plank.position.set(px, -0.12, (px % 2 === 0 ? 0.5 : -0.5));
    viaductGroup.add(plank);
  }

  // Construction barricades & unfinished south edge gap (X=42..56)
  for (let rx = 18; rx < 80; rx += 6) {
    if (rx >= 42 && rx <= 56) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.22), timberMat);
    post.position.set(rx, 0.65, 6.5);
    viaductGroup.add(post);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 0.12), timberMat);
    rail.position.set(rx + 2.8, 1.05, 6.5);
    viaductGroup.add(rail);
  }
  const northRail = new THREE.Mesh(new THREE.BoxGeometry(64, 0.2, 0.18), timberMat);
  northRail.position.set(47, 1.05, -6.5);
  viaductGroup.add(northRail);

  const craneMast = new THREE.Mesh(new THREE.BoxGeometry(0.9, 18, 0.9), steelMat);
  craneMast.position.set(38, 9, -5.5);
  viaductGroup.add(craneMast);
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.65, 19, 0.65), steelMat);
  craneBoom.position.set(45, 13.5, -2.5);
  craneBoom.rotation.z = -0.68;
  craneBoom.rotation.x = 0.22;
  viaductGroup.add(craneBoom);

  const scaffoldPlatform = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.45, 6.0), timberMat);
  scaffoldPlatform.position.set(33, -10.5, 5.5);
  scaffoldPlatform.receiveShadow = true;
  viaductGroup.add(scaffoldPlatform);

  [27.5, 38.5].forEach((sx) => {
    [3.0, 8.0].forEach((sz) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 11, 0.28), timberMat);
      p.position.set(sx, -5.2, sz);
      viaductGroup.add(p);
    });
  });

  const rescueRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.75, 32),
    new THREE.MeshBasicMaterial({ color: 0xf7c552, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  rescueRing.rotation.x = -Math.PI / 2;
  rescueRing.position.set(33, -10.22, 5.5);
  rescueRing.visible = false;
  viaductGroup.add(rescueRing);

  function addViaductLantern(x, y, z, addLight = false) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), ironMat);
    cord.position.y = -0.65;
    pivot.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternGlowMat);
    bulb.position.y = -1.35;
    pivot.add(bulb);
    const halo = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.8, 12, 1, true), lampConeMat);
    halo.position.y = -3.1;
    pivot.add(halo);
    if (addLight) {
      const pt = new THREE.PointLight(0xffaa44, 22, 26, 1.6);
      pt.position.y = -1.4;
      pivot.add(pt);
    }
    viaductGroup.add(pivot);
    swayingLanterns.push({ pivot, phase: Math.random() * Math.PI * 2 });
  }
  addViaductLantern(28, 2.2, 6.5, true);
  addViaductLantern(44, 2.2, 6.5, true);
  addViaductLantern(60, 2.2, 6.5, true);
  addViaductLantern(74, 2.2, 6.5, false);
  addViaductLantern(33, -7.8, 5.5, true);
  addViaductLantern(50, -0.6, 4.5, true);

  // Subtle moonlight fill beneath the main Bloor Viaduct arch so steel ribs & Nicholas read dramatically
  const archFill = new THREE.PointLight(0x88aad6, 26, 52, 1.25);
  archFill.position.set(50, -6.5, 16);
  viaductGroup.add(archFill);

  // =========================================================================
  // 4. ROSEDALE (EDWARDIAN MANSIONS & AUTUMN TREES)
  // =========================================================================
  function buildRosedaleMansion(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const brick = Math.random() > 0.35 ? redBrickMat : buffBrickMat;

    const main = new THREE.Mesh(new THREE.BoxGeometry(11, 8.2, 9.5), brick);
    main.position.y = 4.1;
    main.castShadow = true;
    g.add(main);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.5, 4.6, 4), slateRoofMat);
    roof.position.y = 10.5;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const porch = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 2.6), concreteMat);
    porch.position.set(0, 1.6, 5.5);
    g.add(porch);

    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 1.1), brick);
    chim.position.set(3.2, 11.2, -1.5);
    g.add(chim);

    [-3.2, 0, 3.2].forEach((wx) => {
      [2.6, 5.8].forEach((wy) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.15, 0.14), ironMat);
        frame.position.set(wx, wy, 4.75);
        g.add(frame);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), Math.random() > 0.25 ? warmWinMat : dimWinMat);
        win.position.set(wx, wy, 4.83);
        g.add(win);
      });
    });

    worldGroup.add(g);
    colliders.push({ minX: x - 6.2, maxX: x + 6.2, minZ: z - 5.5, maxZ: z + 6.5 });
  }

  [
    [-82, -28, 0], [-56, -28, 0], [-36, -28, 0], [-2, -28, 0],
    [-82, -68, Math.PI], [-56, -68, Math.PI], [-32, -68, Math.PI], [-6, -68, Math.PI]
  ].forEach(([x, z, r]) => buildRosedaleMansion(x, z, r));

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x33241a, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b2b1e, roughness: 0.9 });
  function addTree(x, y, z, scale = 1) {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * scale, 0.34 * scale, 3.6 * scale, 8), trunkMat);
    trunk.position.y = 1.8 * scale;
    t.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3 * scale, 1), leafMat);
    crown.position.y = 4.6 * scale;
    t.add(crown);
    worldGroup.add(t);
  }

  for (let tx = -95; tx <= 5; tx += 14) {
    addTree(tx, 0, -14, 1.1);
    addTree(tx + 5, 0, -40, 1.25);
    addTree(tx, 0, -56, 1.15);
  }
  for (let rz = -55; rz <= 55; rz += 18) {
    if (Math.abs(rz) < 12) continue;
    addTree(24, -14, rz, 1.4);
    addTree(55, -35, rz, 1.5);
    addTree(130, -35, rz, 1.4);
  }

  // =========================================================================
  // 5. CABBAGETOWN & PARLIAMENT STREET (BAY-AND-GABLE + STOREFRONTS)
  // =========================================================================
  const shopNames = [
    "PARLIAMENT APOTHECARY",
    "TORONTO TAILOR",
    "CABBAGETOWN BAKERY",
    "HARDWARE & IRON",
    "TOBACCONIST",
    "DRY GOODS 1917"
  ];
  let shopIdx = 0;

  function buildParliamentBuilding(x, z, facingDir, isShop = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = facingDir > 0 ? Math.PI / 2 : -Math.PI / 2;

    const brick = (Math.abs(Math.round(z)) % 3 === 0) ? buffBrickMat : redBrickMat;
    const w = 8.4;
    const h = isShop ? 7.8 : 7.2 + (Math.abs(Math.round(z)) % 3) * 0.6;
    const d = 9.5;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brick);
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);

    if (isShop) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, 0.8), concreteMat);
      cornice.position.set(0, h - 0.1, d / 2 + 0.2);
      g.add(cornice);

      const awningMat = new THREE.MeshStandardMaterial({
        color: shopIdx % 2 === 0 ? 0x5c2320 : 0x1e3c2e,
        roughness: 0.85
      });
      const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.16, 2.2), awningMat);
      awning.position.set(0, 3.1, d / 2 + 1.0);
      awning.rotation.x = 0.35;
      g.add(awning);

      const signTex = makeSignTexture(shopNames[shopIdx % shopNames.length]);
      shopIdx++;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.2, 1.15), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 3.85, d / 2 + 0.08);
      g.add(sign);

      const displayFrame = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, 2.35, 0.16), ironMat);
      displayFrame.position.set(0, 1.6, d / 2 + 0.04);
      g.add(displayFrame);
      const displayWin = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.0, 2.1), warmWinMat);
      displayWin.position.set(0, 1.6, d / 2 + 0.13);
      g.add(displayWin);
    } else {
      const gable = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, 3.6, 4), slateRoofMat);
      gable.position.set(0, h + 1.8, 0);
      gable.rotation.y = Math.PI / 4;
      g.add(gable);

      const bay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.2, 1.5), brick);
      bay.position.set(-1.5, 3.0, d / 2 + 0.6);
      g.add(bay);

      const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 2.2), timberMat);
      porchFloor.position.set(2.0, 0.35, d / 2 + 1.0);
      g.add(porchFloor);
      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.25, 2.3), slateRoofMat);
      porchRoof.position.set(2.0, 3.2, d / 2 + 1.0);
      g.add(porchRoof);
    }

    [-2.2, 2.2].forEach((wx) => {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.26), concreteMat);
      sill.position.set(wx, h - 2.75, d / 2 + 0.08);
      g.add(sill);
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 1.75),
        ((Math.abs(Math.round(x + z)) + (wx > 0 ? 1 : 0)) % 3 !== 0) ? warmWinMat : dimWinMat
      );
      win.position.set(wx, h - 1.8, d / 2 + 0.08);
      g.add(win);
    });

    worldGroup.add(g);
    colliders.push({
      minX: x - d / 2 - 0.5,
      maxX: x + d / 2 + 0.5,
      minZ: z - w / 2 - 0.3,
      maxZ: z + w / 2 + 0.3
    });
  }

  for (let bz = 20; bz <= 232; bz += 10.5) {
    if (Math.abs(bz - 82) < 9 || Math.abs(bz - 148) < 9 || Math.abs(bz - 206) < 9) continue;
    buildParliamentBuilding(-36.5, bz, +1, bz % 21 < 10.5);
    buildParliamentBuilding(-3.5, bz, -1, bz % 31.5 < 10.5);
  }
  for (let cz = 35; cz <= 215; cz += 16) {
    if (Math.abs(cz - 82) < 10 || Math.abs(cz - 148) < 10 || Math.abs(cz - 206) < 10) continue;
    buildParliamentBuilding(-58, cz, +1, false);
    buildParliamentBuilding(18, cz, -1, false);
  }

  // =========================================================================
  // 6. 1917 GAS / ARC STREETLAMPS WITH VOLUMETRIC HALOS & TELEGRAPH POLES
  // =========================================================================
  function addStreetLamp(x, z, withLight = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.14, 5.2, 10), ironMat);
    post.position.y = 2.6;
    g.add(post);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), lanternGlowMat);
    head.position.y = 5.3;
    g.add(head);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 10), ironMat);
    cap.position.y = 5.6;
    g.add(cap);
    // Volumetric misty amber light cone beneath lamp
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.1, 14, 1, true), lampConeMat);
    cone.position.y = 2.65;
    g.add(cone);

    if (withLight) {
      const pt = new THREE.PointLight(0xffb454, 16, 26, 1.7);
      pt.position.y = 5.1;
      g.add(pt);
    }
    worldGroup.add(g);
  }

  let lampCount = 0;
  for (let lz = 8; lz <= 246; lz += 22) {
    const side = lampCount % 2 === 0 ? -27.5 : -12.5;
    addStreetLamp(side, lz, lampCount % 2 === 0);
    if (lampCount % 2 === 0) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 8), timberMat);
      pole.position.set(-29.8, 3.8, lz + 9);
      worldGroup.add(pole);
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), timberMat);
      crossbar.position.set(-29.8, 7.0, lz + 9);
      worldGroup.add(crossbar);
    }
    lampCount++;
  }
  [-80, -48, -10, 12].forEach((lx, i) => addStreetLamp(lx, 7.5, i % 2 === 0));
  [-65, -35, -10].forEach((lx) => addStreetLamp(lx, -42, false));

  // =========================================================================
  // 7. EASTERN AVENUE — OHRIDA LAKE RESTAURANT (EXTERIOR)
  // =========================================================================
  const restExt = new THREE.Group();
  restExt.position.set(-20, 0, 265);
  worldGroup.add(restExt);

  const restBody = new THREE.Mesh(new THREE.BoxGeometry(15, 6.2, 11), redBrickMat);
  restBody.position.y = 3.1;
  restBody.castShadow = true;
  restExt.add(restBody);

  const restTrim = new THREE.Mesh(new THREE.BoxGeometry(15.3, 0.5, 11.3), ironMat);
  restTrim.position.y = 6.2;
  restExt.add(restTrim);

  const ohridaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.55),
    new THREE.MeshBasicMaterial({ map: makeSignTexture("OHRIDA LAKE RESTAURANT", "#18130e", "#f0c975") })
  );
  ohridaSign.position.set(0, 4.7, -5.56);
  ohridaSign.rotation.y = Math.PI;
  restExt.add(ohridaSign);

  [-4.2, 4.2].forEach((wx) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ color: 0xb8752e }));
    w.position.set(wx, 2.0, -5.55);
    w.rotation.y = Math.PI;
    restExt.add(w);
  });

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.2), darkWoodMat);
  door.position.set(0, 1.45, -5.55);
  restExt.add(door);

  const restLamp = new THREE.PointLight(0xff9b38, 20, 20, 1.5);
  restLamp.position.set(0, 3.6, -6.8);
  restExt.add(restLamp);

  const doorRing = new THREE.Mesh(
    new THREE.RingGeometry(1.3, 1.8, 28),
    new THREE.MeshBasicMaterial({ color: 0xf7c552, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  doorRing.rotation.x = -Math.PI / 2;
  doorRing.position.set(-20, 0.08, 257.4);
  worldGroup.add(doorRing);

  colliders.push({ minX: -28, maxX: -12, minZ: 259.2, maxZ: 271 });

  // =========================================================================
  // 8. DARK MACEDONIAN RESTAURANT INTERIOR (NIGHTTIME PATIO ATMOSPHERE)
  // =========================================================================
  const interiorOrigin = new THREE.Vector3(-200, 0, 260);
  const interiorGroup = new THREE.Group();
  interiorGroup.position.copy(interiorOrigin);
  scene.add(interiorGroup);

  const darkWallMat = new THREE.MeshStandardMaterial({ color: 0x0b0a0e, roughness: 0.95 });
  const darkFloorMat = new THREE.MeshStandardMaterial({
    map: darkWoodMaps.map,
    bumpMap: darkWoodMaps.bumpMap,
    bumpScale: 0.05,
    color: 0x5c4432,
    roughness: 0.85
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xdfa95c, roughness: 0.12, transparent: true, opacity: 0.78 });
  const bottleMat = new THREE.MeshStandardMaterial({ color: 0x1c3a1a, roughness: 0.2, metalness: 0.25 });

  const iFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), darkFloorMat);
  iFloor.rotation.x = -Math.PI / 2;
  interiorGroup.add(iFloor);

  const iCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), darkWallMat);
  iCeil.rotation.x = Math.PI / 2;
  iCeil.position.y = 6.2;
  interiorGroup.add(iCeil);

  [
    [0, 3.1, -8, 18, 6.2, 0.3],
    [0, 3.1, 8, 18, 6.2, 0.3],
    [-9, 3.1, 0, 0.3, 6.2, 16],
    [9, 3.1, 0, 0.3, 6.2, 16]
  ].forEach(([wx, wy, wz, sw, sh, sd]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), darkWallMat);
    wall.position.set(wx, wy, wz);
    interiorGroup.add(wall);
  });

  // Overhead Macedonian patio pergola beams & dim hanging patio filament bulbs
  for (let bz = -6; bz <= 6; bz += 3) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.22, 0.22), darkWoodMat);
    beam.position.set(0, 4.6, bz);
    interiorGroup.add(beam);
  }
  [
    [-4.2, 3.8, -3.5], [3.8, 3.9, -4.0], [-4.5, 3.8, 3.5], [4.2, 3.9, 3.2], [0, 3.7, -5.8]
  ].forEach(([lx, ly, lz]) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternGlowMat);
    bulb.position.set(lx, ly, lz);
    interiorGroup.add(bulb);
    const pl = new THREE.PointLight(0xff9438, 12, 16, 1.6);
    pl.position.set(lx, ly - 0.15, lz);
    interiorGroup.add(pl);
  });

  // Rustic bar counter & backlit bottles
  const barCounter = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.15, 1.2), darkWoodMat);
  barCounter.position.set(0, 0.58, -6.2);
  interiorGroup.add(barCounter);
  for (let bx = -2.8; bx <= 2.8; bx += 0.7) {
    const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.3, 8), bottleMat);
    bt.position.set(bx, 1.3, -6.5);
    interiorGroup.add(bt);
  }

  // Hero corner wooden table
  const heroTableTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.1), darkWoodMat);
  heroTableTop.position.set(0, 0.82, 0);
  interiorGroup.add(heroTableTop);
  const heroTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.8, 10), darkWoodMat);
  heroTableLeg.position.set(0, 0.4, 0);
  interiorGroup.add(heroTableLeg);

  [-1.05, 1.05].forEach((cx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), darkWoodMat);
    seat.position.set(cx, 0.48, 0);
    interiorGroup.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.55), darkWoodMat);
    back.position.set(cx + (cx > 0 ? 0.24 : -0.24), 0.8, 0);
    interiorGroup.add(back);
  });

  const tableLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.24, 10), lanternGlowMat);
  tableLantern.position.set(0, 0.99, -0.24);
  interiorGroup.add(tableLantern);
  const tableLight = new THREE.PointLight(0xffa445, 28, 14, 1.4);
  tableLight.position.set(0, 1.35, -0.15);
  interiorGroup.add(tableLight);

  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.072, 0.34, 12), bottleMat);
  bottle.position.set(0.18, 1.04, 0.18);
  interiorGroup.add(bottle);

  const glassNicholas = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 12), glassMat);
  glassNicholas.position.set(-0.36, 0.93, 0.1);
  interiorGroup.add(glassNicholas);

  const glassNun = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 12), glassMat);
  glassNun.position.set(0.36, 0.93, 0.05);
  interiorGroup.add(glassNun);

  // Sculpted Macedonian laborers relaxing at surrounding shadowed tables
  let patronIdx = 0;
  [[-4.5, -3.2], [4.4, -3.0], [-4.8, 3.4], [4.5, 3.3]].forEach(([tx, tz]) => {
    const tt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 1.0), darkWoodMat);
    tt.position.set(tx, 0.8, tz);
    interiorGroup.add(tt);
    [-0.78, 0.78].forEach((ox) => {
      const patron = createSeatedPatron(patronIdx++);
      patron.position.set(tx + ox, 0, tz);
      patron.rotation.y = ox < 0 ? Math.PI / 2 : -Math.PI / 2;
      interiorGroup.add(patron);
    });
  });

  // =========================================================================
  // 9. LIVING 1917 TRAFFIC & REACTIVE BYSTANDER PEDESTRIANS
  // =========================================================================
  const carColors = [0x14171c, 0x261d18, 0x18251e, 0x1c1e26, 0x2c1b1b];
  for (let i = 0; i < 5; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const car = createModelT(carColors[i % carColors.length]);
    const laneX = dir > 0 ? -23.5 : -16.5;
    const startZ = 25 + i * 44;
    car.position.set(laneX, 0, startZ);
    car.rotation.y = dir > 0 ? 0 : Math.PI;
    worldGroup.add(car);
    vehicles.push({ mesh: car, axis: "z", dir, speed: 6.5 + (i % 3) * 1.4, min: 14, max: 242, baseSpeed: 6.5 + (i % 3) * 1.4 });
  }
  const bloorCar = createModelT(0x181c24);
  bloorCar.position.set(-70, 0, -3.2);
  bloorCar.rotation.y = Math.PI / 2;
  worldGroup.add(bloorCar);
  vehicles.push({ mesh: bloorCar, axis: "x", dir: 1, speed: 7.2, min: -105, max: 8, baseSpeed: 7.2 });

  const cart1 = createHorseCart();
  cart1.position.set(-16.5, 0, 120);
  cart1.rotation.y = Math.PI;
  worldGroup.add(cart1);
  vehicles.push({ mesh: cart1, axis: "z", dir: -1, speed: 3.6, min: 18, max: 238, baseSpeed: 3.6 });

  const cart2 = createHorseCart();
  cart2.position.set(-45, 0, 253);
  cart2.rotation.y = Math.PI / 2;
  worldGroup.add(cart2);
  vehicles.push({ mesh: cart2, axis: "x", dir: 1, speed: 3.2, min: -90, max: 30, baseSpeed: 3.2 });

  // 16 sculpted 1917 pedestrians who dynamically react to Nicholas's dislocated shoulder!
  for (let p = 0; p < 16; p++) {
    const pedObj = createPedestrian(p);
    const sideX = p % 2 === 0 ? -28.4 : -11.6;
    const pz = 22 + p * 14.5;
    const dir = p % 3 === 0 ? -1 : 1;
    pedObj.root.position.set(sideX, 0.16, pz);
    pedObj.root.rotation.y = dir > 0 ? 0 : Math.PI;
    worldGroup.add(pedObj.root);
    pedestrians.push({
      obj: pedObj,
      baseX: sideX,
      dir,
      speed: 1.4 + (p % 4) * 0.18,
      min: 15,
      max: 242,
      phase: p * 1.1,
      remark: BYSTANDER_REMARKS[p % BYSTANDER_REMARKS.length],
      reacting: false
    });
  }

  // =========================================================================
  // 10. VISIBLE WIND STREAKS OVER BLOOR VIADUCT
  // =========================================================================
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xb6cce4, transparent: true, opacity: 0.24, depthWrite: false });
  for (let s = 0; s < 42; s++) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 6.0 + (s % 4) * 2.4), streakMat.clone());
    streak.position.set(20 + Math.random() * 90, -18 + Math.random() * 24, -26 + Math.random() * 52);
    worldGroup.add(streak);
    windStreaks.push({ mesh: streak, baseSpeed: 18 + Math.random() * 14 });
  }

  function updateWorld(dt, t, gustStrength, playerPos, injuredMode = false) {
    for (const l of swayingLanterns) {
      const sway = Math.sin(t * (2.2 + gustStrength * 2.8) + l.phase) * (0.14 + gustStrength * 0.58);
      l.pivot.rotation.x = sway;
      l.pivot.rotation.z = sway * 0.45;
    }

    for (const ws of windStreaks) {
      const spd = ws.baseSpeed * (0.55 + gustStrength * 2.5);
      ws.mesh.position.z += spd * dt;
      ws.mesh.position.x -= spd * 0.12 * dt;
      ws.mesh.material.opacity = 0.08 + gustStrength * 0.36;
      if (ws.mesh.position.z > 32) {
        ws.mesh.position.z = -30;
        ws.mesh.position.x = 20 + Math.random() * 88;
      }
    }

    tableLight.intensity = 26 + Math.sin(t * 7.5) * 2.2 + Math.cos(t * 13.1) * 1.1;
    doorRing.material.opacity = 0.55 + Math.sin(t * 4) * 0.35;
    if (rescueRing.visible) {
      const sc = 1 + Math.sin(t * 5) * 0.08;
      rescueRing.scale.set(sc, sc, 1);
    }

    for (const v of vehicles) {
      let blocked = false;
      if (playerPos) {
        const dx = playerPos.x - v.mesh.position.x;
        const dz = playerPos.z - v.mesh.position.z;
        if (dx * dx + dz * dz < 60) {
          const forwardDot = v.axis === "z" ? dz * v.dir : dx * v.dir;
          if (forwardDot > 0) blocked = true;
        }
      }
      const targetSpd = blocked ? 0 : v.baseSpeed;
      v.speed += (targetSpd - v.speed) * Math.min(1, dt * 5);

      if (v.axis === "z") {
        v.mesh.position.z += v.dir * v.speed * dt;
        if (v.dir > 0 && v.mesh.position.z > v.max) v.mesh.position.z = v.min;
        if (v.dir < 0 && v.mesh.position.z < v.min) v.mesh.position.z = v.max;
      } else {
        v.mesh.position.x += v.dir * v.speed * dt;
        if (v.dir > 0 && v.mesh.position.x > v.max) v.mesh.position.x = v.min;
        if (v.dir < 0 && v.mesh.position.x < v.min) v.mesh.position.x = v.max;
      }
      if (v.mesh.userData.wheels) {
        for (const w of v.mesh.userData.wheels) w.rotation.x += v.speed * dt * 1.4;
      }
    }

    // Update pedestrians & collect active bystander reactions when Nicholas is injured!
    const activeRemarks = [];
    for (const p of pedestrians) {
      let reacting = false;
      if (playerPos && injuredMode) {
        const dx = playerPos.x - p.obj.root.position.x;
        const dz = playerPos.z - p.obj.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 14.5) {
          reacting = true;
          // Turn smoothly to face Nicholas & the nun, step slightly back toward curb, raise hand in alarm!
          const targetRot = Math.atan2(dx, dz);
          p.obj.root.rotation.y = targetRot;
          const curbX = p.baseX < -20 ? -29.8 : -10.2;
          p.obj.root.position.x += (curbX - p.obj.root.position.x) * Math.min(1, dt * 3);
          p.obj.setPose("alarmed", t + p.phase, 0);
          if (dist < 13.5 && activeRemarks.length < 2) {
            activeRemarks.push({
              pos: new THREE.Vector3(p.obj.root.position.x, 2.05, p.obj.root.position.z),
              text: p.remark
            });
          }
        }
      }
      p.reacting = reacting;
      if (!reacting) {
        p.obj.root.position.x += (p.baseX - p.obj.root.position.x) * Math.min(1, dt * 2);
        p.obj.root.position.z += p.dir * p.speed * dt;
        p.obj.root.rotation.y = p.dir > 0 ? 0 : Math.PI;
        p.obj.setPose("walk", t + p.phase, p.speed);
        if (p.dir > 0 && p.obj.root.position.z > p.max) p.dir = -1;
        else if (p.dir < 0 && p.obj.root.position.z < p.min) p.dir = 1;
      }
    }

    return activeRemarks;
  }

  return {
    worldGroup,
    interiorGroup,
    interiorOrigin,
    colliders,
    vehicles,
    pedestrians,
    rescueRing,
    doorRing,
    glassNicholas,
    glassNun,
    updateWorld
  };
}
