import * as THREE from "three";

// Realistic sculpted 1917 human materials (zero blocky primitives)
const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a887, roughness: 0.58, metalness: 0.02 });
const skinPaleMat = new THREE.MeshStandardMaterial({ color: 0xe2bda4, roughness: 0.55, metalness: 0.02 });
const darkHairMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.78 });
const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ece6, roughness: 0.3 });
const irisMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.2 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.52, metalness: 0.12 });
const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e1510, roughness: 0.55, metalness: 0.1 });
const brassMat = new THREE.MeshStandardMaterial({ color: 0xd8a846, roughness: 0.28, metalness: 0.85 });

// Smooth sculpted human head with jaw, brow, nose, eyes, ears, and neck
function buildSculptedHead(skin = skinMat, withMustache = false, withHair = true) {
  const head = new THREE.Group();

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 12), skin);
  neck.position.y = -0.09;
  head.add(neck);

  // Cranium (smooth organic ellipsoid)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 16), skin);
  cranium.scale.set(0.92, 1.06, 1.02);
  cranium.position.y = 0.03;
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted lower jaw / chin
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), skin);
  jaw.scale.set(0.86, 0.92, 0.96);
  jaw.position.set(0, -0.038, 0.022);
  head.add(jaw);

  // Sculpted nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.062, 8), skin);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, 0.005, 0.118);
  head.add(nose);

  // Subtle brow ridge
  const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.078, 4, 8), skin);
  brow.rotation.z = Math.PI / 2;
  brow.position.set(0, 0.045, 0.098);
  head.add(brow);

  // Recessed realistic eyes (sclera + iris)
  [-0.042, 0.042].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), eyeWhiteMat);
    sclera.position.set(ex, 0.026, 0.098);
    head.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), irisMat);
    iris.position.set(ex, 0.026, 0.111);
    head.add(iris);
  });

  // Ears
  [-0.105, 0.105].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skin);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(ex, 0.01, -0.008);
    head.add(ear);
  });

  if (withHair) {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.123, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), darkHairMat);
    hairCap.scale.set(0.94, 1.04, 1.04);
    hairCap.position.set(0, 0.04, -0.012);
    head.add(hairCap);
  }

  if (withMustache) {
    [-1, 1].forEach((s) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.036, 4, 8), darkHairMat);
      m.position.set(s * 0.024, -0.036, 0.106);
      m.rotation.z = s * -0.26;
      m.rotation.y = s * 0.25;
      head.add(m);
    });
  }

  return head;
}

// Smooth articulated arm (shoulder -> upper arm -> elbow -> forearm -> sculpted hand)
function buildSculptedArm(xSide, sleeveMat, forearmMat, handMat = skinMat) {
  const shoulder = new THREE.Group();
  shoulder.position.set(xSide * 0.235, 0.21, 0);

  const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), sleeveMat);
  shoulder.add(deltoid);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 6, 12), sleeveMat);
  upper.position.y = -0.14;
  upper.castShadow = true;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.y = -0.28;
  shoulder.add(elbow);

  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.20, 6, 12), forearmMat);
  forearm.position.y = -0.12;
  forearm.castShadow = true;
  elbow.add(forearm);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), handMat);
  hand.scale.set(0.85, 1.15, 0.65);
  hand.position.y = -0.26;
  elbow.add(hand);

  shoulder.userData.elbow = elbow;
  return shoulder;
}

// Smooth articulated leg (hip -> thigh -> knee -> calf -> sculpted leather boot)
function buildSculptedLeg(xSide, pantsMat) {
  const hip = new THREE.Group();
  hip.position.set(xSide * 0.108, 0.84, 0);

  const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.30, 6, 12), pantsMat);
  thigh.position.y = -0.19;
  thigh.castShadow = true;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.40;
  hip.add(knee);

  const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.30, 6, 12), pantsMat);
  calf.position.y = -0.18;
  calf.castShadow = true;
  knee.add(calf);

  // Sculpted period leather lace-up boot
  const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.060, 0.14, 10), bootMat);
  bootShaft.position.y = -0.35;
  knee.add(bootShaft);
  const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.11, 6, 10), bootMat);
  bootFoot.rotation.x = Math.PI / 2;
  bootFoot.position.set(0, -0.40, 0.055);
  knee.add(bootFoot);

  hip.userData.knee = knee;
  return hip;
}

// Anatomically tapered male torso using LatheGeometry
function makeTorsoGeometry() {
  const pts = [
    new THREE.Vector2(0.01, -0.28),
    new THREE.Vector2(0.155, -0.26), // pelvis/hips
    new THREE.Vector2(0.148, -0.12), // tapered waist
    new THREE.Vector2(0.175, 0.05),  // ribcage
    new THREE.Vector2(0.205, 0.21),  // broad chest/shoulders
    new THREE.Vector2(0.12, 0.28),   // trapezius
    new THREE.Vector2(0.01, 0.29)
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.12, 1.0, 0.72); // realistic oval chest cross-section!
  return geo;
}

export function createNicholas() {
  const root = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x332b24, roughness: 0.84 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262320, roughness: 0.88 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3c3127, roughness: 0.86 });

  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Sculpted torso (shirt + waistcoat)
  const chestMesh = new THREE.Mesh(makeTorsoGeometry(), shirtMat);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  const vestGeo = makeTorsoGeometry();
  vestGeo.scale(1.03, 0.88, 1.04);
  const vestMesh = new THREE.Mesh(vestGeo, vestMat);
  vestMesh.position.y = -0.02;
  vestMesh.castShadow = true;
  torso.add(vestMesh);

  // Leather climbing harness & brass ring
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 8, 20), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.14, 0.76, 1);
  belt.position.y = -0.20;
  torso.add(belt);

  [-0.10, 0.10].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.44, 4, 8), leatherMat);
    strap.position.set(sx, 0.02, 0.125);
    torso.add(strap);
    const backStrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.44, 4, 8), leatherMat);
    backStrap.position.set(sx, 0.02, -0.125);
    torso.add(backStrap);
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 16), brassMat);
  ring.position.set(0, 0.14, -0.16);
  torso.add(ring);

  // Sculpted Head with mustache & period flat cap
  const head = buildSculptedHead(skinMat, true, true);
  head.position.set(0, 0.42, 0.01);
  torso.add(head);

  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  capCrown.scale.set(0.98, 0.62, 1.12);
  capCrown.position.set(0, 0.088, 0.01);
  capCrown.rotation.x = -0.08;
  head.add(capCrown);

  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9), capMat);
  capBrim.position.set(0, 0.078, 0.068);
  capBrim.rotation.x = 0.14;
  head.add(capBrim);

  // Articulated rolled-sleeve arms & legs
  const armL = buildSculptedArm(-1, shirtMat, skinMat, skinMat);
  const armR = buildSculptedArm(1, shirtMat, skinMat, skinMat);
  torso.add(armL, armR);

  const legL = buildSculptedLeg(-1, pantsMat);
  const legR = buildSculptedLeg(1, pantsMat);
  root.add(legL, legR);

  return {
    root,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    harnessAnchor: ring,
    setPose(mode, t, speed = 0, injured = false, spasm = 0) {
      const elbL = armL.userData.elbow;
      const elbR = armR.userData.elbow;
      const knL = legL.userData.knee;
      const knR = legR.userData.knee;

      if (mode === "rope") {
        torso.position.y = 1.12;
        torso.rotation.set(0.14, 0, Math.sin(t * 2.1) * 0.06);
        head.rotation.set(-0.18, Math.sin(t * 1.4) * 0.15, 0);
        armL.rotation.set(-2.25 + Math.sin(t * 2.8) * 0.1, 0, -0.22);
        elbL.rotation.set(-0.35, 0, 0);
        if (injured) {
          armR.rotation.set(-0.35, 0.2, -0.35);
          elbR.rotation.set(-0.85, 0, -0.4);
        } else {
          armR.rotation.set(-2.05 + Math.cos(t * 2.6) * 0.14, 0, 0.25);
          elbR.rotation.set(-0.35, 0, 0);
        }
        legL.rotation.set(0.28 + Math.sin(t * 2.4) * 0.12, 0, 0);
        knL.rotation.set(0.35, 0, 0);
        legR.rotation.set(-0.18 + Math.cos(t * 2.4) * 0.12, 0, 0);
        knR.rotation.set(0.25, 0, 0);
      } else if (mode === "seated") {
        torso.position.y = 0.94;
        torso.rotation.set(0.08, 0, injured ? -0.11 : 0);
        head.rotation.set(0.05, Math.sin(t * 0.6) * 0.06, 0);
        legL.rotation.set(-1.38, 0, 0); knL.rotation.set(1.38, 0, 0);
        legR.rotation.set(-1.38, 0, 0); knR.rotation.set(1.38, 0, 0);
        armL.rotation.set(-0.68, 0, 0.12); elbL.rotation.set(-0.65, 0, 0);
        armR.rotation.set(injured ? -0.45 : -0.62, 0.25, injured ? -0.48 : -0.12);
        elbR.rotation.set(injured ? -1.15 : -0.65, 0, 0);
      } else {
        const w = speed > 0.05 ? Math.sin(t * (injured ? 5.6 : 8.2)) : 0;
        const limpDip = injured && speed > 0.05 ? Math.max(0, w) * 0.10 : 0;
        torso.position.y = 1.12 - limpDip - spasm * 0.06;
        torso.rotation.set(
          (speed > 0.05 ? 0.09 : 0.03) + (injured ? 0.11 : 0) + spasm * 0.12,
          0,
          injured ? -0.18 - limpDip * 0.7 - spasm * 0.1 : 0
        );
        head.rotation.set(injured ? 0.12 + spasm * 0.14 : 0, Math.sin(t * 0.9) * 0.05, injured ? 0.08 : 0);

        legL.rotation.set(w * (injured ? 0.42 : 0.58), 0, 0);
        knL.rotation.set(Math.max(0, -w) * 0.48, 0, 0);
        legR.rotation.set(-w * (injured ? 0.20 : 0.58), 0, 0);
        knR.rotation.set(Math.max(0, w) * (injured ? 0.22 : 0.48), 0, 0);

        if (injured) {
          // Left arm reaches across to support injured right shoulder / lean on nun
          armL.rotation.set(-0.55 - w * 0.18, 0, 0.22);
          elbL.rotation.set(-0.62, 0, 0);
          // Dislocated right arm hanging hunched & clutched across chest
          armR.rotation.set(-0.48, 0.35, -0.45);
          elbR.rotation.set(-1.32, 0, -0.25);
        } else {
          armL.rotation.set(-w * 0.46, 0, 0.06);
          elbL.rotation.set(-0.22, 0, 0);
          armR.rotation.set(w * 0.46, 0, -0.06);
          elbR.rotation.set(-0.22, 0, 0);
        }
      }
    }
  };
}

// Smooth flowing Nun habit using LatheGeometry + sculpted head, wimple & fluttering veil
export function createNun(isHero = false) {
  const root = new THREE.Group();
  const habitMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x15161c : 0x1a1c22,
    roughness: 0.88
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.68 });

  const body = new THREE.Group();
  root.add(body);

  // Flowing sculpted habit skirt & bodice (LatheGeometry — zero cones/cubes!)
  const skirtPts = [
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.24, 0.62),
    new THREE.Vector2(0.17, 0.96),
    new THREE.Vector2(0.16, 1.15),
    new THREE.Vector2(0.185, 1.32),
    new THREE.Vector2(0.11, 1.42),
    new THREE.Vector2(0.01, 1.43)
  ];
  const habitGeo = new THREE.LatheGeometry(skirtPts, 22);
  habitGeo.scale(1.06, 1.0, 0.86);
  const habitMesh = new THREE.Mesh(habitGeo, habitMat);
  habitMesh.castShadow = true;
  body.add(habitMesh);

  // Sculpted white wimple / guimpe draped smoothly over chest & shoulders
  const wimplePts = [
    new THREE.Vector2(0.19, 1.16),
    new THREE.Vector2(0.195, 1.30),
    new THREE.Vector2(0.125, 1.43),
    new THREE.Vector2(0.06, 1.45)
  ];
  const wimpleGeo = new THREE.LatheGeometry(wimplePts, 18);
  wimpleGeo.scale(1.08, 1.0, 0.90);
  const wimple = new THREE.Mesh(wimpleGeo, whiteMat);
  body.add(wimple);

  // Sculpted female head
  const head = buildSculptedHead(skinPaleMat, false, false);
  head.position.set(0, 1.54, 0.01);
  body.add(head);

  // Smooth white coif framing the face
  const coif = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), whiteMat);
  coif.scale.set(0.96, 1.08, 1.02);
  coif.position.set(0, 0.032, -0.012);
  head.add(coif);

  // Flowing draped black veil (smooth curved lathe/shell behind head)
  const veilPivot = new THREE.Group();
  veilPivot.position.set(0, 0.08, -0.03);
  head.add(veilPivot);

  const veilTop = new THREE.Mesh(new THREE.SphereGeometry(0.136, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), habitMat);
  veilTop.scale.set(0.98, 1.02, 1.08);
  veilPivot.add(veilTop);

  const veilDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.44, 14, 1, true, Math.PI * 0.65, Math.PI * 1.7), habitMat);
  veilDrape.material.side = THREE.DoubleSide;
  veilDrape.position.set(0, -0.18, -0.05);
  veilDrape.rotation.x = 0.16;
  veilPivot.add(veilDrape);

  // Articulated habited arms
  const armL = buildSculptedArm(-1, habitMat, habitMat, skinPaleMat);
  armL.position.set(-0.20, 1.35, 0);
  const armR = buildSculptedArm(1, habitMat, habitMat, skinPaleMat);
  armR.position.set(0.20, 1.35, 0);
  body.add(armL, armR);

  return {
    root,
    body,
    head,
    veil: veilPivot,
    armL,
    armR,
    setPose(mode, t, speed = 0) {
      const elbL = armL.userData.elbow;
      const elbR = armR.userData.elbow;
      if (mode === "falling") {
        body.position.y = 0;
        body.rotation.set(0.55 + Math.sin(t * 7) * 0.16, 0, Math.cos(t * 6) * 0.24);
        armL.rotation.set(-2.3 + Math.sin(t * 9) * 0.35, 0, -0.55); elbL.rotation.set(-0.25, 0, 0);
        armR.rotation.set(-2.3 + Math.cos(t * 9) * 0.35, 0, 0.55); elbR.rotation.set(-0.25, 0, 0);
        veilPivot.rotation.x = 0.72 + Math.sin(t * 14) * 0.22;
      } else if (mode === "clinging") {
        body.position.y = 0;
        body.rotation.set(0.14, 0, 0);
        armL.rotation.set(-1.25, 0, 0.42); elbL.rotation.set(-0.7, 0, 0);
        armR.rotation.set(-1.25, 0, -0.42); elbR.rotation.set(-0.7, 0, 0);
        veilPivot.rotation.x = 0.5 + Math.sin(t * 10) * 0.16;
      } else if (mode === "lost") {
        const w = speed > 0.05 ? Math.sin(t * 6.2) : 0;
        body.position.y = Math.abs(w) * 0.025;
        body.rotation.set(0.06, 0, w * 0.025);
        head.rotation.set(0.04, Math.sin(t * 1.8) * 0.42, 0); // Looking around in confusion!
        armL.rotation.set(-0.75, 0, 0.25); elbL.rotation.set(-0.85, 0, 0);
        armR.rotation.set(-0.55 + Math.sin(t * 2.2) * 0.18, 0, -0.2); elbR.rotation.set(-0.65, 0, 0);
        veilPivot.rotation.x = 0.28 + Math.sin(t * 7) * 0.1;
      } else if (mode === "horror") {
        body.position.y = 0;
        body.rotation.set(0.12, 0, 0);
        head.rotation.set(0.28, 0, 0);
        armL.rotation.set(-1.55, 0, -0.25); elbL.rotation.set(-0.3, 0, 0);
        armR.rotation.set(-1.55, 0, 0.25); elbR.rotation.set(-0.3, 0, 0);
        veilPivot.rotation.x = 0.65 + Math.sin(t * 12) * 0.18;
      } else if (mode === "seated") {
        body.position.y = -0.22;
        body.rotation.set(0.05, 0, 0);
        head.rotation.set(0.04, Math.sin(t * 0.55) * 0.05, 0);
        armL.rotation.set(-0.62, 0, 0.14); elbL.rotation.set(-0.75, 0, 0);
        armR.rotation.set(-0.62, 0, -0.14); elbR.rotation.set(-0.75, 0, 0);
        veilPivot.rotation.x = 0.12;
      } else if (mode === "supporting") {
        const w = speed > 0.05 ? Math.sin(t * 5.6) : 0;
        body.position.y = Math.abs(w) * 0.025;
        body.rotation.set(0.05, 0, 0.06);
        head.rotation.set(0.02, -0.28, 0); // Looking warmly toward Nicholas
        armL.rotation.set(-0.68, 0, 0.42); elbL.rotation.set(-0.65, 0, 0);
        armR.rotation.set(w * 0.22, 0, -0.06); elbR.rotation.set(-0.25, 0, 0);
        veilPivot.rotation.x = 0.16 + Math.sin(t * 4) * 0.04;
      } else {
        const w = speed > 0.05 ? Math.sin(t * 7.0) : 0;
        body.position.y = Math.abs(w) * 0.025;
        body.rotation.set(0, 0, w * 0.025);
        head.rotation.set(0, 0, 0);
        armL.rotation.set(-0.35 + w * 0.2, 0, 0.06); elbL.rotation.set(-0.4, 0, 0);
        armR.rotation.set(-0.35 - w * 0.2, 0, -0.06); elbR.rotation.set(-0.4, 0, 0);
        veilPivot.rotation.x = 0.22 + Math.sin(t * 6) * 0.07;
      }
    }
  };
}

// Realistic 1917 Toronto Pedestrian (sculpted wool overcoat, bowler/fedora/Edwardian hat, articulated arms for reacting!)
export function createPedestrian(seed = 0) {
  const root = new THREE.Group();
  const coatColors = [0x262930, 0x382c23, 0x202c27, 0x3c342d, 0x3e2628, 0x1f242c];
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColors[seed % coatColors.length],
    roughness: 0.85
  });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.9 });

  const isWoman = seed % 3 === 0;
  const torso = new THREE.Group();
  torso.position.y = 1.10;
  root.add(torso);

  // Tailored 1917 long wool coat using LatheGeometry
  const coatPts = isWoman
    ? [
        new THREE.Vector2(0.32, -0.92),
        new THREE.Vector2(0.26, -0.50),
        new THREE.Vector2(0.15, -0.10),
        new THREE.Vector2(0.175, 0.14),
        new THREE.Vector2(0.11, 0.26),
        new THREE.Vector2(0.01, 0.27)
      ]
    : [
        new THREE.Vector2(0.22, -0.58),
        new THREE.Vector2(0.19, -0.24),
        new THREE.Vector2(0.175, 0.02),
        new THREE.Vector2(0.205, 0.20),
        new THREE.Vector2(0.12, 0.27),
        new THREE.Vector2(0.01, 0.28)
      ];
  const coatGeo = new THREE.LatheGeometry(coatPts, 16);
  coatGeo.scale(1.08, 1.0, 0.78);
  const coatMesh = new THREE.Mesh(coatGeo, coatMat);
  coatMesh.castShadow = true;
  torso.add(coatMesh);

  const head = buildSculptedHead(isWoman ? skinPaleMat : skinMat, !isWoman && seed % 2 === 0, true);
  head.position.set(0, 0.40, 0.01);
  torso.add(head);

  // 1917 Bowler / Fedora / Edwardian wide-brim hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(isWoman ? 0.21 : 0.165, isWoman ? 0.22 : 0.17, 0.016, 16), hatMat);
  brim.position.y = 0.095;
  head.add(brim);
  const crown = new THREE.Mesh(
    isWoman ? new THREE.CylinderGeometry(0.115, 0.125, 0.08, 14) : new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatMat
  );
  crown.position.y = isWoman ? 0.14 : 0.095;
  head.add(crown);

  const armL = buildSculptedArm(-1, coatMat, coatMat, isWoman ? skinPaleMat : skinMat);
  const armR = buildSculptedArm(1, coatMat, coatMat, isWoman ? skinPaleMat : skinMat);
  torso.add(armL, armR);

  let legL = null, legR = null;
  if (!isWoman) {
    legL = buildSculptedLeg(-1, pantsMat);
    legR = buildSculptedLeg(1, pantsMat);
    root.add(legL, legR);
  }

  return {
    root,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    setPose(mode, t, speed = 0) {
      const elbL = armL.userData.elbow;
      const elbR = armR.userData.elbow;
      if (mode === "alarmed") {
        torso.rotation.set(0.08, 0, 0);
        head.rotation.set(0.04, Math.sin(t * 2.5) * 0.12, 0);
        armL.rotation.set(-1.15 + Math.sin(t * 4) * 0.08, 0, -0.22);
        elbL.rotation.set(-0.75, 0, 0);
        armR.rotation.set(-0.85, 0, 0.18);
        elbR.rotation.set(-0.95, 0, 0);
        if (legL) { legL.rotation.x = 0; legR.rotation.x = 0; }
      } else {
        const w = speed > 0.05 ? Math.sin(t * 6.4) : 0;
        torso.rotation.set(0.03, 0, 0);
        head.rotation.set(0, 0, 0);
        armL.rotation.set(-w * 0.35, 0, 0.05); elbL.rotation.set(-0.2, 0, 0);
        armR.rotation.set(w * 0.35, 0, -0.05); elbR.rotation.set(-0.2, 0, 0);
        if (legL) {
          legL.rotation.x = w * 0.48;
          legR.rotation.x = -w * 0.48;
        }
      }
    }
  };
}

// Sculpted Seated Macedonian Laborer for Ohrida Lake Restaurant background
export function createSeatedPatron(seed = 0) {
  const g = new THREE.Group();
  const shirtColors = [0x2a231e, 0x22262b, 0x2e2621, 0x1e2521];
  const mat = new THREE.MeshStandardMaterial({ color: shirtColors[seed % shirtColors.length], roughness: 0.88 });
  const torso = new THREE.Mesh(makeTorsoGeometry(), mat);
  torso.position.y = 0.96;
  g.add(torso);
  const head = buildSculptedHead(skinMat, seed % 2 === 0, true);
  head.position.set(0, 1.38, 0.01);
  g.add(head);
  const armL = buildSculptedArm(-1, mat, mat, skinMat);
  armL.position.set(-0.22, 1.15, 0);
  armL.rotation.set(-0.75, 0, 0.12);
  armL.userData.elbow.rotation.x = -0.7;
  const armR = buildSculptedArm(1, mat, mat, skinMat);
  armR.position.set(0.22, 1.15, 0);
  armR.rotation.set(-0.72, 0, -0.14);
  armR.userData.elbow.rotation.x = -0.65;
  g.add(armL, armR);
  return g;
}

// Detailed 1917 Model T Touring Car with curved fenders, brass radiator, spoked wheels & light pools
export function createModelT(colorHex = 0x14171d) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.48 });
  const fenderMat = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.38, metalness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1c1916, roughness: 0.88 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x191817, roughness: 0.86 });
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x98b4c8, roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.58 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffe49c });

  // Running boards & lower frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 3.85), fenderMat);
  frame.position.y = 0.48;
  car.add(frame);

  // Curved arched fenders over all 4 wheels
  const fenderGeo = new THREE.TorusGeometry(0.56, 0.11, 8, 14, Math.PI);
  [[-0.86, 1.24], [0.86, 1.24], [-0.86, -1.2], [0.86, -1.2]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(fenderGeo, fenderMat);
    f.rotation.y = Math.PI / 2;
    f.position.set(fx, 0.48, fz);
    car.add(f);
  });

  // Sculpted rounded engine hood
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 1.38, 12, 1, false, -Math.PI / 2, Math.PI), bodyMat);
  hood.rotation.z = Math.PI / 2;
  hood.rotation.y = Math.PI / 2;
  hood.position.set(0, 0.96, 1.15);
  car.add(hood);
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.48, 1.38), bodyMat);
  hoodBase.position.set(0, 0.74, 1.15);
  car.add(hoodBase);

  // Iconic 1917 Brass Radiator Grille
  const rad = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.76, 0.12), brassMat);
  rad.position.set(0, 0.92, 1.86);
  car.add(rad);
  const radCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), brassMat);
  radCap.position.set(0, 1.34, 1.86);
  car.add(radCap);

  // Touring passenger tub
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.84, 1.84), bodyMat);
  cabin.position.set(0, 0.98, -0.46);
  cabin.castShadow = true;
  car.add(cabin);

  // Canvas folding roof & slender brass-trimmed pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 1.96), roofMat);
  roof.position.set(0, 1.98, -0.48);
  car.add(roof);
  [[-0.70, 0.42], [0.70, 0.42], [-0.70, -1.36], [0.70, -1.36]].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 8), fenderMat);
    pillar.position.set(px, 1.65, pz);
    car.add(pillar);
  });

  // Brass-framed windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.04), glassMat);
  windshield.position.set(0, 1.64, 0.44);
  car.add(windshield);

  // Brass headlamps + volumetric road beams
  [-0.56, 0.56].forEach((lx) => {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 12), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.position.set(lx, 0.94, 1.92);
    car.add(casing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.125, 12), lampGlow);
    lens.position.set(lx, 0.94, 2.03);
    car.add(lens);
  });

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdf91,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7.5, 14, 1, true), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.78, 5.8);
  car.add(beam);

  // Spoked wheels with rubber tires & brass hubcaps
  const wheels = [];
  [[-0.90, 1.24], [0.90, 1.24], [-0.90, -1.2], [0.90, -1.2]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.46, wz);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 10, 18), tireMat);
    tire.rotation.y = Math.PI / 2;
    wg.add(tire);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.80, 6), spokeMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wg.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10), brassMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    car.add(wg);
    wheels.push(wg);
  });

  car.userData.wheels = wheels;
  return car;
}

export function createHorseCart() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x563820, roughness: 0.88 });
  const horseMat = new THREE.MeshStandardMaterial({ color: 0x452a18, roughness: 0.75 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.68, 2.55), woodMat);
  bed.position.set(0, 1.05, -0.8);
  bed.castShadow = true;
  group.add(bed);

  const wheels = [];
  [[-0.90, -0.8], [0.90, -0.8]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.58, wz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 16), woodMat);
    rim.rotation.y = Math.PI / 2;
    wg.add(rim);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.08, 6), woodMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wg.add(spoke);
    }
    group.add(wg);
    wheels.push(wg);
  });

  // Sculpted organic horse (capsules & spheres, zero boxes!)
  const hBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.92, 8, 14), horseMat);
  hBody.rotation.x = Math.PI / 2;
  hBody.position.set(0, 1.18, 1.48);
  group.add(hBody);

  const hNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.52, 6, 10), horseMat);
  hNeck.position.set(0, 1.58, 2.12);
  hNeck.rotation.x = 0.55;
  group.add(hNeck);

  const hHead = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 6, 10), horseMat);
  hHead.position.set(0, 1.84, 2.44);
  hHead.rotation.x = 1.15;
  group.add(hHead);

  [[-0.20, 1.86], [0.20, 1.86], [-0.20, 1.05], [0.20, 1.05]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.72, 6, 8), horseMat);
    leg.position.set(lx, 0.45, lz);
    group.add(leg);
  });

  group.userData.wheels = wheels;
  return group;
}
