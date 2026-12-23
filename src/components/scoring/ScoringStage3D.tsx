import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type ScoringSceneKind =
  | 'idle'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'four'
  | 'six'
  | 'wicket';

export interface ScoringSceneEvent {
  kind: ScoringSceneKind;
  seq: number;
}

interface ScoringStage3DProps {
  event: ScoringSceneEvent;
}

interface ArticulatedBatsman {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  batPivot: THREE.Group;
  baseX: number;
  side: 1 | -1; // current end: -1 left crease, +1 right crease
}

interface ArticulatedUmpire {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
}

interface StumpSet {
  root: THREE.Group;
  bails: THREE.Mesh[];
  bailOrigins: THREE.Vector3[];
}

interface BurstParticle {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
}

const CREASE_X = 2.25;
const STUMP_X = 2.68;

const EVENT_BADGE: Record<Exclude<ScoringSceneKind, 'idle'>, { label: string; colorClass: string }> = {
  run1: { label: '1 RUN', colorClass: 'bg-emerald-500/25 border-emerald-300/60 text-emerald-100' },
  run2: { label: '2 RUNS', colorClass: 'bg-emerald-500/30 border-emerald-300/70 text-emerald-100' },
  run3: { label: '3 RUNS', colorClass: 'bg-teal-500/30 border-teal-300/70 text-teal-100' },
  four: { label: 'FOUR!', colorClass: 'bg-sky-500/35 border-sky-300/80 text-sky-100' },
  six: { label: 'SIX!', colorClass: 'bg-pink-500/35 border-pink-300/80 text-pink-100' },
  wicket: { label: 'WICKET!', colorClass: 'bg-rose-500/40 border-rose-300/80 text-rose-100' },
};

const EVENT_DURATION: Record<Exclude<ScoringSceneKind, 'idle'>, number> = {
  run1: 1.45,
  run2: 2.55,
  run3: 3.55,
  four: 3.1,
  six: 3.4,
  wicket: 2.6,
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl');
    if (!gl) return true;
    const dbg = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String((gl as WebGLRenderingContext).getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : String((gl as WebGLRenderingContext).getParameter((gl as WebGLRenderingContext).RENDERER));
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

function createOutfieldTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich stadium turf stripes
    const stripes = 14;
    const stripeW = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#0d5e37' : '#0f7242';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
    }
    // Subtle radial floodlight sheen
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 260);
    grad.addColorStop(0, 'rgba(134, 239, 172, 0.14)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.04)');
    grad.addColorStop(1, 'rgba(3, 18, 12, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPitchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#c8a978');
    grad.addColorStop(0.5, '#dcc295');
    grad.addColorStop(1, '#c3a16e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    // Subtle pitch wear marks near creases
    ctx.fillStyle = 'rgba(120, 88, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(85, 80, 42, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(427, 80, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine grain
    for (let i = 0; i < 650; i++) {
      const gx = (i * 73) % 512;
      const gy = (i * 41) % 160;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,65,30,0.08)';
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBatsman(jerseyHex: number, trimHex: number, helmetHex: number, startSide: 1 | -1): ArticulatedBatsman {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68e63, roughness: 0.65, metalness: 0.05 });
  const jerseyMat = new THREE.MeshStandardMaterial({ color: jerseyHex, roughness: 0.55, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.4, metalness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.1 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.35, metalness: 0.28 });
  const batWoodMat = new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.58, metalness: 0.04 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });

  // Torso (jersey)
  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.22), jerseyMat);
  torsoMesh.position.y = 0.96;
  body.add(torsoMesh);

  // Chest stripe trim
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.09, 0.23), trimMat);
  stripe.position.y = 1.03;
  body.add(stripe);

  // Hip block
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.14, 0.21), jerseyMat);
  hips.position.y = 0.69;
  body.add(hips);

  // Head + Helmet
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skinMat);
  skull.position.y = 0.08;
  head.add(skull);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    helmetMat
  );
  dome.position.y = 0.1;
  head.add(dome);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.12), helmetMat);
  visor.position.set(0, 0.11, 0.13);
  visor.rotation.x = 0.18;
  head.add(visor);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.02), darkMat);
  grille.position.set(0, 0.055, 0.155);
  head.add(grille);
  body.add(head);

  // Legs pivoted at hips (y = 0.64)
  const makeLeg = (offsetX: number) => {
    const leg = new THREE.Group();
    leg.position.set(offsetX, 0.64, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.3, 10), jerseyMat);
    thigh.position.y = -0.15;
    leg.add(thigh);

    // Batting pad on lower leg
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.34, 0.12), padMat);
    pad.position.set(0, -0.43, 0.03);
    leg.add(pad);

    const kneeRoll = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.13), trimMat);
    kneeRoll.position.set(0, -0.29, 0.035);
    leg.add(kneeRoll);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.2), shoeMat);
    shoe.position.set(0, -0.605, 0.055);
    leg.add(shoe);

    return leg;
  };

  const leftLeg = makeLeg(-0.09);
  const rightLeg = makeLeg(0.09);
  body.add(leftLeg, rightLeg);

  // Arms pivoted at shoulders
  const makeArm = (offsetX: number) => {
    const arm = new THREE.Group();
    arm.position.set(offsetX, 1.13, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.043, 0.28, 10), jerseyMat);
    upper.position.y = -0.14;
    arm.add(upper);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.036, 0.22, 10), skinMat);
    forearm.position.y = -0.35;
    arm.add(forearm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), padMat);
    glove.position.y = -0.47;
    arm.add(glove);

    return arm;
  };

  const leftArm = makeArm(-0.22);
  const rightArm = makeArm(0.22);

  // Cricket bat attached to right arm
  const batPivot = new THREE.Group();
  batPivot.position.set(0, -0.46, 0.04);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), gripMat);
  handle.position.y = -0.04;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.44, 0.036), batWoodMat);
  blade.position.y = -0.35;
  batPivot.add(handle, blade);
  rightArm.add(batPivot);

  body.add(leftArm, rightArm);

  // Face inward along the pitch (+X if at left crease, -X if at right crease)
  root.position.set(startSide * CREASE_X, 0, startSide === -1 ? 0.34 : -0.34);
  root.rotation.y = startSide === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    batPivot,
    baseX: startSide * CREASE_X,
    side: startSide,
  };
}

function buildUmpire(): ArticulatedUmpire {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  root.add(torso);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98258, roughness: 0.65, metalness: 0.04 });
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.15 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.2 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65, metalness: 0.08 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.4, metalness: 0.2 });

  // Legs (static grounded stance)
  for (const offsetX of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.66, 12), trouserMat);
    leg.position.set(offsetX, 0.35, 0);
    root.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.21), shoeMat);
    shoe.position.set(offsetX, 0.032, 0.055);
    root.add(shoe);
  }

  // White umpire blazer coat
  const coatBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.25), coatMat);
  coatBody.position.y = 0.96;
  torso.add(coatBody);

  // Subtle dark tie/collar strip for instant crispness
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.02), trimMat);
  placket.position.set(0, 1.04, 0.128);
  torso.add(placket);

  // Head + classic wide-brim umpire sun hat
  const head = new THREE.Group();
  head.position.set(0, 1.3, 0);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), skinMat);
  face.position.y = 0.09;
  head.add(face);

  const sunglasses = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.04), trimMat);
  sunglasses.position.set(0, 0.11, 0.12);
  head.add(sunglasses);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.028, 24), coatMat);
  hatBrim.position.y = 0.19;
  head.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.14, 18), coatMat);
  hatCrown.position.y = 0.27;
  head.add(hatCrown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.166, 0.169, 0.035, 18), hatBandMat);
  hatBand.position.y = 0.215;
  head.add(hatBand);
  torso.add(head);

  // Two-joint articulated arms for crystal-clear FOUR (side wave) & SIX (both arms high)
  const makeUmpireArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.18, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.31, 10), coatMat);
    upper.position.y = -0.155;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.31;

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 10), coatMat);
    lower.position.y = -0.14;
    elbow.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    hand.position.y = -0.3;
    elbow.add(hand);

    shoulder.add(elbow);
    return { shoulder, elbow };
  };

  const left = makeUmpireArm(-1);
  const right = makeUmpireArm(1);
  torso.add(left.shoulder, right.shoulder);

  // Centered upstage behind the pitch, clearly visible right behind/above total runs
  root.position.set(0, 0, -1.65);
  root.scale.setScalar(1.38);

  return {
    root,
    torso,
    head,
    leftArm: left.shoulder,
    rightArm: right.shoulder,
    leftForearm: left.elbow,
    rightForearm: right.elbow,
  };
}

function buildStumps(xPos: number): StumpSet {
  const root = new THREE.Group();
  root.position.set(xPos, 0, 0);

  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.48, metalness: 0.05 });
  const bailMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4, metalness: 0.1 });

  for (const zOff of [-0.14, 0, 0.14]) {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 10), stumpMat);
    stump.position.set(0, 0.36, zOff);
    root.add(stump);
  }

  const bails: THREE.Mesh[] = [];
  const bailOrigins: THREE.Vector3[] = [];
  for (const zOff of [-0.07, 0.07]) {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.13, 8), bailMat);
    bail.rotation.x = Math.PI * 0.5;
    bail.position.set(0, 0.735, zOff);
    root.add(bail);
    bails.push(bail);
    bailOrigins.push(bail.position.clone());
  }

  return { root, bails, bailOrigins };
}

export const ScoringStage3D: React.FC<ScoringStage3DProps> = ({ event }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const eventRef = useRef<ScoringSceneEvent>(event);
  const [webglFailed, setWebglFailed] = useState(false);
  const [activeBadge, setActiveBadge] = useState<{ label: string; colorClass: string } | null>(null);

  useEffect(() => {
    eventRef.current = event;
    if (event.kind === 'idle' || event.seq === 0) return;

    const badge = EVENT_BADGE[event.kind];
    setActiveBadge(badge);

    const ms = Math.round(EVENT_DURATION[event.kind] * 1000);
    const timer = window.setTimeout(() => {
      setActiveBadge(null);
    }, ms);

    return () => window.clearTimeout(timer);
  }, [event]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const rect = container.getBoundingClientRect();
    const width = Math.max(rect.width, 300);
    const height = Math.max(rect.height, 160);
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x071029, 0.052);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 2.75, 7.6);
    camera.lookAt(0, 0.92, -0.4);

    // Stadium floodlight illumination
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b3b24, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(4.5, 8.5, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-5.5, 5.2, -4.5);
    scene.add(rimLight);

    const accentSpot = new THREE.PointLight(0x38bdf8, 0, 14, 1.4);
    accentSpot.position.set(0, 3.6, -1.2);
    scene.add(accentSpot);

    // Emerald mowed outfield
    const outfieldTex = createOutfieldTexture();
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(11, 56),
      new THREE.MeshStandardMaterial({
        map: outfieldTex,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    outfield.rotation.x = -Math.PI * 0.5;
    outfield.position.y = -0.02;
    scene.add(outfield);

    // 22-yard cricket pitch strip
    const pitchTex = createPitchTexture();
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.03, 1.75),
      new THREE.MeshStandardMaterial({
        map: pitchTex,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    pitch.position.y = -0.005;
    scene.add(pitch);

    // Crisp white crease lines
    const creaseMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (const side of [-1, 1] as const) {
      // Popping crease
      const pop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 1.56), creaseMat);
      pop.position.set(side * CREASE_X, 0.014, 0);
      scene.add(pop);

      // Bowling crease
      const bowl = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 1.24), creaseMat);
      bowl.position.set(side * STUMP_X, 0.014, 0);
      scene.add(bowl);

      // Return creases
      for (const zSide of [-1, 1] as const) {
        const ret = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.012, 0.045), creaseMat);
        ret.position.set(side * (STUMP_X - 0.16), 0.014, zSide * 0.6);
        scene.add(ret);
      }
    }

    // Glowing stadium boundary ring (pulses on FOUR / SIX)
    const boundaryRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
    });
    const boundaryRing = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.045, 10, 80), boundaryRingMat);
    boundaryRing.rotation.x = Math.PI * 0.5;
    boundaryRing.position.y = 0.04;
    scene.add(boundaryRing);

    // Expanding shockwave ring for FOUR / SIX celebrations
    const waveRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const waveRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.42, 64), waveRingMat);
    waveRing.rotation.x = -Math.PI * 0.5;
    waveRing.position.y = 0.06;
    scene.add(waveRing);

    // Vertical celebratory sky beam for SIX
    const sixBeamMat = new THREE.MeshBasicMaterial({
      color: 0xec0068,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sixBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.55, 7.5, 28, 1, true), sixBeamMat);
    sixBeam.position.set(0, 3.6, -1.65);
    scene.add(sixBeam);

    // Stumps at both ends
    const leftStumps = buildStumps(-STUMP_X);
    const rightStumps = buildStumps(STUMP_X);
    scene.add(leftStumps.root, rightStumps.root);

    // Articulated 3D characters
    const batsmanA = buildBatsman(0x2563eb, 0xfbbf24, 0x1e3a8a, -1);
    const batsmanB = buildBatsman(0x0284c7, 0xe0f2fe, 0x0c4a6e, 1);
    const umpire = buildUmpire();
    scene.add(batsmanA.root, batsmanB.root, umpire.root);

    // Subtle 4D floating ambient stadium motes
    const ambientCount = 56;
    const ambientPos = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 10;
      ambientPos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
      ambientPos[i * 3 + 2] = -3.5 + Math.random() * 6.5;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
    const ambientMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.08,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    scene.add(ambientPoints);

    // Dynamic burst particles (dust trails, FOUR blue sparks, SIX pink/gold fireworks)
    const maxParticles = 72;
    const burstPositions = new Float32Array(maxParticles * 3);
    const burstData: BurstParticle[] = Array.from({ length: maxParticles }, () => ({
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      x: 0,
      y: -20,
      z: 0,
    }));
    for (let i = 0; i < maxParticles; i++) {
      burstPositions[i * 3 + 1] = -20;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.17,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    scene.add(burstPoints);

    const spawnBurst = (
      originX: number,
      originY: number,
      originZ: number,
      colorHex: number,
      spread: number,
      upBias: number,
      count: number
    ) => {
      burstMat.color.setHex(colorHex);
      burstMat.opacity = 0.95;
      for (let i = 0; i < Math.min(count, maxParticles); i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = spread * (0.45 + Math.random() * 0.75);
        const p = burstData[i];
        p.x = originX + (Math.random() - 0.5) * 0.35;
        p.y = originY + Math.random() * 0.25;
        p.z = originZ + (Math.random() - 0.5) * 0.35;
        p.vx = Math.cos(angle) * speed;
        p.vy = upBias * (0.55 + Math.random() * 0.85);
        p.vz = Math.sin(angle) * speed * 0.7;
        p.life = 0;
        p.maxLife = 0.7 + Math.random() * 0.95;
      }
    };

    // Animation state
    let lastHandledSeq = eventRef.current.seq;
    let activeKind: ScoringSceneKind = 'idle';
    let animElapsed = 0;
    let animDuration = 0;
    let totalClock = 0;

    // Track permanent end swap across odd runs
    let startSideA: 1 | -1 = -1;
    let startSideB: 1 | -1 = 1;
    let targetCrossings = 0;

    // Smooth camera targets
    const camPosTarget = new THREE.Vector3(0, 2.75, 7.6);
    const camLookTarget = new THREE.Vector3(0, 0.92, -0.4);
    const currentLook = new THREE.Vector3(0, 0.92, -0.4);

    const startAnimation = (kind: ScoringSceneKind) => {
      activeKind = kind;
      animElapsed = 0;
      if (kind === 'idle') {
        animDuration = 0;
        return;
      }
      animDuration = EVENT_DURATION[kind];
      startSideA = batsmanA.side;
      startSideB = batsmanB.side;

      if (kind === 'run1') {
        targetCrossings = 1;
        spawnBurst(0, 0.15, 0, 0xe2e8f0, 1.3, 1.1, 24);
      } else if (kind === 'run2') {
        targetCrossings = 2;
        spawnBurst(0, 0.15, 0, 0xfde68a, 1.7, 1.3, 32);
      } else if (kind === 'run3') {
        targetCrossings = 3;
        spawnBurst(0, 0.15, 0, 0x6ee7b7, 2.0, 1.4, 42);
      } else if (kind === 'four') {
        targetCrossings = 0;
        spawnBurst(0, 1.85, -1.5, 0x38bdf8, 3.3, 2.8, prefersReducedMotion ? 16 : 64);
      } else if (kind === 'six') {
        targetCrossings = 0;
        spawnBurst(0, 2.35, -1.55, 0xf472b6, 3.8, 4.4, prefersReducedMotion ? 20 : 72);
      } else if (kind === 'wicket') {
        targetCrossings = 0;
        spawnBurst(STUMP_X, 0.72, 0, 0xfb7185, 2.4, 2.6, 36);
      }
    };

    const resetBatsmanPose = (b: ArticulatedBatsman, breath: number) => {
      b.body.position.y = Math.sin(breath) * 0.015;
      b.body.rotation.x = 0.06;
      b.leftLeg.rotation.x = 0.08;
      b.rightLeg.rotation.x = -0.06;
      b.leftArm.rotation.x = -0.35 + Math.sin(breath) * 0.05;
      b.leftArm.rotation.z = -0.15;
      b.rightArm.rotation.x = -0.32 + Math.sin(breath) * 0.05;
      b.rightArm.rotation.z = 0.15;
      b.batPivot.rotation.x = -0.15;
      b.batPivot.rotation.z = 0.1;
      b.root.rotation.y = b.side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
      b.root.position.x = b.side * CREASE_X;
      b.root.position.z = b.side === -1 ? 0.34 : -0.34;
    };

    const applyRunPose = (
      b: ArticulatedBatsman,
      fromSide: 1 | -1,
      totalCrossings: number,
      progress: number,
      phaseOffset: number
    ) => {
      const scaled = progress * totalCrossings;
      const legIndex = Math.min(Math.floor(scaled), totalCrossings - 1);
      const legT = scaled >= totalCrossings ? 1 : scaled - legIndex;
      // Ease in-out within each crossing so crease turns feel crisp
      const easedT = legT < 0.5 ? 2 * legT * legT : 1 - Math.pow(-2 * legT + 2, 2) / 2;
      const dirSign = legIndex % 2 === 0 ? -fromSide : fromSide; // going from current side toward opposite
      const segStart = -dirSign;
      const segEnd = dirSign;
      const curX = THREE.MathUtils.lerp(segStart * CREASE_X, segEnd * CREASE_X, easedT);
      b.root.position.x = curX;
      b.root.position.z = (fromSide === -1 ? 0.34 : -0.34);

      // Face direction of sprint
      b.root.rotation.y = dirSign === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;

      // Dynamic stride cycle
      const stride = scaled * Math.PI * 5.2 + phaseOffset;
      const swing = Math.sin(stride);
      b.leftLeg.rotation.x = swing * 0.72;
      b.rightLeg.rotation.x = -swing * 0.72;
      b.leftArm.rotation.x = -swing * 0.65;
      b.rightArm.rotation.x = swing * 0.45 - 0.35;
      b.batPivot.rotation.x = -0.35;
      b.batPivot.rotation.z = 0.25;
      b.body.rotation.x = 0.24; // forward sprint lean
      b.body.position.y = Math.abs(Math.cos(stride)) * 0.08;
    };

    const resetStumps = (set: StumpSet) => {
      set.bails.forEach((bail, idx) => {
        bail.position.copy(set.bailOrigins[idx]);
        bail.rotation.set(Math.PI * 0.5, 0, 0);
      });
    };

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 200);
      const h = Math.max(entry.contentRect.height, 140);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastNow = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      totalClock += dt;

      // Trigger new event when parent bumps seq
      if (eventRef.current.seq !== lastHandledSeq) {
        lastHandledSeq = eventRef.current.seq;
        startAnimation(eventRef.current.kind);
      }

      // Default idle resets
      let boundaryOpacity = 0.22 + Math.sin(totalClock * 1.4) * 0.04;
      boundaryRingMat.color.setHex(0x38bdf8);
      accentSpot.intensity = THREE.MathUtils.lerp(accentSpot.intensity, 0, dt * 3.5);
      waveRingMat.opacity = THREE.MathUtils.lerp(waveRingMat.opacity, 0, dt * 4);
      sixBeamMat.opacity = THREE.MathUtils.lerp(sixBeamMat.opacity, 0, dt * 3.5);

      // Gentle ambient float
      const ambArr = ambientGeo.attributes.position.array as Float32Array;
      if (!prefersReducedMotion) {
        for (let i = 0; i < ambientCount; i++) {
          ambArr[i * 3 + 1] += Math.sin(totalClock * 0.8 + i) * dt * 0.09;
        }
        ambientGeo.attributes.position.needsUpdate = true;
      }

      // Update burst particles
      const bArr = burstGeo.attributes.position.array as Float32Array;
      let anyAlive = false;
      for (let i = 0; i < maxParticles; i++) {
        const p = burstData[i];
        if (p.life < p.maxLife && p.y > -10) {
          anyAlive = true;
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 4.2 * dt; // gravity
          bArr[i * 3] = p.x;
          bArr[i * 3 + 1] = p.y;
          bArr[i * 3 + 2] = p.z;
        } else {
          bArr[i * 3 + 1] = -20;
        }
      }
      burstGeo.attributes.position.needsUpdate = true;
      if (!anyAlive) {
        burstMat.opacity = THREE.MathUtils.lerp(burstMat.opacity, 0, dt * 5);
      } else {
        burstMat.opacity = Math.max(0, burstMat.opacity - dt * 0.35);
      }

      // Default camera framing
      const idleSway = prefersReducedMotion ? 0 : Math.sin(totalClock * 0.48) * 0.38;
      camPosTarget.set(idleSway, 2.75, 7.6);
      camLookTarget.set(0, 0.96, -0.45);

      // Default relaxed umpire pose (negative Z = left outward, positive Z = right outward)
      let umpLeftArmZ = -0.08;
      let umpRightArmZ = 0.08;
      let umpLeftArmX = 0;
      let umpRightArmX = 0;
      let umpLeftForeX = 0;
      let umpRightForeX = 0;
      let umpLeftForeZ = 0;
      let umpRightForeZ = 0;
      let umpTorsoY = Math.sin(totalClock * 1.6) * 0.014;
      let umpTorsoRotY = 0;
      let umpRootZ = -1.65;

      if (activeKind !== 'idle') {
        animElapsed += dt;
        const progress = Math.min(animElapsed / Math.max(animDuration, 0.1), 1);

        if (activeKind === 'run1' || activeKind === 'run2' || activeKind === 'run3') {
          // Batsmen sprint across creases 1, 2, or 3 full times!
          applyRunPose(batsmanA, startSideA, targetCrossings, progress, 0);
          applyRunPose(batsmanB, startSideB, targetCrossings, progress, Math.PI * 0.65);

          // Umpire tracks the running batsmen subtly
          umpTorsoRotY = Math.sin(progress * targetCrossings * Math.PI) * 0.25;
          camPosTarget.set(
            Math.sin(progress * Math.PI) * 0.35,
            2.95,
            7.45
          );
          camLookTarget.set(0, 0.78, 0.1);
          boundaryRingMat.color.setHex(0x34d399);
          boundaryOpacity = 0.4 + Math.sin(progress * Math.PI) * 0.22;

          if (progress >= 1) {
            // Commit final crease sides (odd runs swap ends)
            if (targetCrossings % 2 === 1) {
              batsmanA.side = (startSideA * -1) as 1 | -1;
              batsmanB.side = (startSideB * -1) as 1 | -1;
            }
            activeKind = 'idle';
          }
        } else if (activeKind === 'four') {
          // Batsmen relax happily
          resetBatsmanPose(batsmanA, totalClock * 2);
          resetBatsmanPose(batsmanB, totalClock * 2 + 1);

          // Umpire classic FOUR signal: right arm swept horizontally side-to-side across body
          const raise = Math.min(progress / 0.14, 1);
          const settle = progress > 0.85 ? 1 - (progress - 0.85) / 0.15 : 1;
          const intensity = Math.min(raise, settle);
          const wave = Math.sin(animElapsed * 9.8);

          umpRootZ = THREE.MathUtils.lerp(-1.65, -1.12, intensity);
          umpRightArmZ = THREE.MathUtils.lerp(0.08, Math.PI * 0.48 + wave * 0.12, intensity);
          umpRightArmX = THREE.MathUtils.lerp(0, -0.82, intensity);
          umpRightForeZ = wave * 0.42 * intensity;
          umpRightForeX = -0.35 * intensity;
          umpLeftArmZ = THREE.MathUtils.lerp(-0.08, -0.22, intensity);
          umpTorsoRotY = wave * 0.2 * intensity;

          // Electric-blue camera & expanding boundary wave
          camPosTarget.set(Math.sin(animElapsed * 1.4) * 0.25, 2.35, 6.2);
          camLookTarget.set(0, 1.32, -1.05);
          boundaryRingMat.color.setHex(0x0ea5e9);
          boundaryOpacity = 0.68 + Math.sin(animElapsed * 10) * 0.2;
          accentSpot.color.setHex(0x0ea5e9);
          accentSpot.intensity = 6.5 * intensity;

          const waveT = (animElapsed * 0.95) % 1;
          waveRing.scale.setScalar(1 + waveT * 3.8);
          waveRingMat.color.setHex(0x0ea5e9);
          waveRingMat.opacity = (1 - waveT) * 0.72 * intensity;

          if (progress >= 1) activeKind = 'idle';
        } else if (activeKind === 'six') {
          // Batsmen celebrate gently
          resetBatsmanPose(batsmanA, totalClock * 2.4);
          resetBatsmanPose(batsmanB, totalClock * 2.4 + 1.2);

          // Umpire classic SIX signal: BOTH arms raised straight skyward!
          const raise = Math.min(progress / 0.16, 1);
          const settle = progress > 0.86 ? 1 - (progress - 0.86) / 0.14 : 1;
          const intensity = Math.min(raise, settle);
          const pulse = Math.sin(animElapsed * 6.5) * 0.04;

          umpRootZ = THREE.MathUtils.lerp(-1.65, -1.1, intensity);
          umpLeftArmZ = THREE.MathUtils.lerp(-0.08, -Math.PI * 0.92 + pulse, intensity);
          umpRightArmZ = THREE.MathUtils.lerp(0.08, Math.PI * 0.92 - pulse, intensity);
          umpLeftForeZ = -0.06 * intensity;
          umpRightForeZ = 0.06 * intensity;
          umpTorsoY = Math.abs(Math.sin(animElapsed * 3.2)) * 0.045 * intensity;

          // Heroic low-angle camera + magenta-gold beam & expanding ring
          camPosTarget.set(Math.sin(animElapsed * 1.2) * 0.35, 2.05, 6.05);
          camLookTarget.set(0, 1.55, -1.15);
          boundaryRingMat.color.setHex(0xec0068);
          boundaryOpacity = 0.82 + Math.sin(animElapsed * 12) * 0.16;
          accentSpot.color.setHex(0xec0068);
          accentSpot.intensity = 9.5 * intensity;

          sixBeamMat.opacity = (0.28 + Math.sin(animElapsed * 8) * 0.08) * intensity;
          sixBeam.rotation.y = animElapsed * 1.5;

          const waveT = (animElapsed * 1.1) % 1;
          waveRing.scale.setScalar(1 + waveT * 4.4);
          waveRingMat.color.setHex(0xf472b6);
          waveRingMat.opacity = (1 - waveT) * 0.8 * intensity;

          if (progress >= 1) activeKind = 'idle';
        } else if (activeKind === 'wicket') {
          resetBatsmanPose(batsmanA, totalClock * 1.5);
          resetBatsmanPose(batsmanB, totalClock * 1.5 + 1);

          // Bails pop off right stumps + umpire raises right arm OUT!
          const popT = Math.min(progress / 0.65, 1);
          rightStumps.bails.forEach((bail, idx) => {
            const origin = rightStumps.bailOrigins[idx];
            const dir = idx === 0 ? -1 : 1;
            bail.position.set(
              origin.x - popT * 0.5,
              origin.y + Math.sin(popT * Math.PI) * 1.1,
              origin.z + dir * popT * 0.65
            );
            bail.rotation.set(Math.PI * 0.5 + popT * 9, popT * 7 * dir, popT * 5);
          });

          const raise = Math.min(progress / 0.15, 1);
          const settle = progress > 0.82 ? 1 - (progress - 0.82) / 0.18 : 1;
          const intensity = Math.min(raise, settle);
          umpRightArmZ = THREE.MathUtils.lerp(-0.08, Math.PI * 0.88, intensity);
          umpRightForeX = -0.1 * intensity;

          accentSpot.color.setHex(0xf43f5e);
          accentSpot.intensity = 7.2 * intensity;
          boundaryRingMat.color.setHex(0xf43f5e);
          boundaryOpacity = 0.72 * intensity + 0.2;

          if (progress >= 1) {
            resetStumps(rightStumps);
            activeKind = 'idle';
          }
        }
      } else {
        resetBatsmanPose(batsmanA, totalClock * 1.7);
        resetBatsmanPose(batsmanB, totalClock * 1.7 + 1.4);
        resetStumps(rightStumps);
        resetStumps(leftStumps);
      }

      // Smoothly interpolate umpire joints & position
      const blend = Math.min(dt * 12, 1);
      umpire.leftArm.rotation.z = THREE.MathUtils.lerp(umpire.leftArm.rotation.z, umpLeftArmZ, blend);
      umpire.rightArm.rotation.z = THREE.MathUtils.lerp(umpire.rightArm.rotation.z, umpRightArmZ, blend);
      umpire.leftArm.rotation.x = THREE.MathUtils.lerp(umpire.leftArm.rotation.x, umpLeftArmX, blend);
      umpire.rightArm.rotation.x = THREE.MathUtils.lerp(umpire.rightArm.rotation.x, umpRightArmX, blend);
      umpire.leftForearm.rotation.x = THREE.MathUtils.lerp(umpire.leftForearm.rotation.x, umpLeftForeX, blend);
      umpire.rightForearm.rotation.x = THREE.MathUtils.lerp(umpire.rightForearm.rotation.x, umpRightForeX, blend);
      umpire.leftForearm.rotation.z = THREE.MathUtils.lerp(umpire.leftForearm.rotation.z, umpLeftForeZ, blend);
      umpire.rightForearm.rotation.z = THREE.MathUtils.lerp(umpire.rightForearm.rotation.z, umpRightForeZ, blend);
      umpire.torso.position.y = umpTorsoY;
      umpire.torso.rotation.y = THREE.MathUtils.lerp(umpire.torso.rotation.y, umpTorsoRotY, blend);
      umpire.root.position.z = THREE.MathUtils.lerp(umpire.root.position.z, umpRootZ, blend);

      // Update boundary glow
      boundaryRingMat.opacity = boundaryOpacity;

      // Smooth camera tracking
      camera.position.lerp(camPosTarget, Math.min(dt * 4.5, 1));
      currentLook.lerp(camLookTarget, Math.min(dt * 5.2, 1));
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });
      outfieldTex.dispose();
      pitchTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {webglFailed ? (
        <div
          data-theme-lock="dark"
          className="w-full h-full bg-gradient-to-b from-emerald-950/60 via-[#0d1c3d]/70 to-emerald-950/80 flex items-end justify-center pb-4"
        >
          <div className="w-3/4 h-6 rounded-full bg-amber-200/20 border border-white/25" />
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full opacity-95" />
      )}

      {/* Subtle readability scrim keeps foreground score crisp while keeping 3D characters vivid */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6,12,34,0.48) 0%, rgba(6,12,34,0.14) 56%, rgba(6,12,34,0.36) 100%)',
        }}
      />

      {/* Active event badge (only shown during live run/boundary/wicket animation) */}
      {activeBadge && (
        <div
          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full border backdrop-blur-md text-[10px] font-black tracking-widest uppercase shadow-lg animate-pulse ${activeBadge.colorClass}`}
        >
          {activeBadge.label}
        </div>
      )}
    </div>
  );
};
