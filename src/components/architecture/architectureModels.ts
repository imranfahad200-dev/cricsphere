import * as THREE from 'three';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  NodeHealthStatus,
} from '../../types/architecture';

export interface Node3DVisualHandle {
  nodeId: string;
  layer: ArchitectureLayer;
  group: THREE.Group;
  position: THREE.Vector3;
  crystal: THREE.Mesh;
  orbitalRing: THREE.Mesh;
  baseGlowRing: THREE.Mesh;
  weakBeacon: THREE.Mesh;
  meterBars: THREE.Mesh[];
  accentMaterial: THREE.MeshStandardMaterial;
  crystalMaterial: THREE.MeshStandardMaterial;
  ringMaterial: THREE.MeshBasicMaterial;
  beaconMaterial: THREE.MeshStandardMaterial;
  barMaterials: THREE.MeshStandardMaterial[];
  badgeSprite: THREE.Sprite;
  badgeTexture: THREE.CanvasTexture;
  badgeCanvas: HTMLCanvasElement;
  lastBadgeSignature: string;
  lastStatus: NodeHealthStatus;
  lastLoadScore: number;
  lastIsWeak: boolean;
  lastIsSelected: boolean;
  baseY: number;
}

const STATUS_COLORS: Record<NodeHealthStatus, { main: number; emissive: number; css: string; tag: string }> = {
  healthy: { main: 0x10b981, emissive: 0x059669, css: '#34d399', tag: 'HEALTHY' },
  busy: { main: 0x38bdf8, emissive: 0x0284c7, css: '#38bdf8', tag: 'HIGH TRAFFIC' },
  overloaded: { main: 0xef4444, emissive: 0xdc2626, css: '#f87171', tag: 'OVERLOADED' },
  weak: { main: 0xf59e0b, emissive: 0xd97706, css: '#fbbf24', tag: 'WEAK' },
  disabled: { main: 0x475569, emissive: 0x1e293b, css: '#94a3b8', tag: 'LOCKED' },
};

const LAYER_BASE_COLORS: Record<ArchitectureLayer, number> = {
  client_ui: 0x22d3ee,
  app_modules: 0x10b981,
  api_gateway: 0x6366f1,
  realtime_engine: 0x38bdf8,
  data_persistence: 0xa855f7,
};

/**
 * Computes deterministic, non-overlapping 3D spatial coordinates grouped by tier.
 */
export function computeArchitectureLayoutPositions(
  nodes: ArchitectureNodeTelemetry[]
): Map<string, THREE.Vector3> {
  const positions = new Map<string, THREE.Vector3>();

  // 1. Core API Gateway & Real-Time Layer (Center Elevated Core)
  const coreCoords: Record<string, THREE.Vector3> = {
    core_api_gateway: new THREE.Vector3(0, 1.1, 0),
    core_auth_gateway: new THREE.Vector3(-4.6, 0.7, -1.6),
    core_realtime_ws: new THREE.Vector3(4.6, 0.7, -1.6),
  };
  for (const n of nodes) {
    if (coreCoords[n.id]) {
      positions.set(n.id, coreCoords[n.id].clone());
    }
  }

  // 2. Client UI Layer (North Arc)
  const clientNodes = nodes.filter((n) => n.layer === 'client_ui');
  const clientSpacing = 6.2;
  const clientStartX = -((clientNodes.length - 1) * clientSpacing) / 2;
  clientNodes.forEach((n, idx) => {
    const x = clientStartX + idx * clientSpacing;
    const zCurve = -16.8 + Math.abs(x) * 0.14;
    positions.set(n.id, new THREE.Vector3(x, 0.25, zCurve));
  });

  // 3. Data Persistence Layer (South Vault Row)
  const storeNodes = nodes.filter((n) => n.layer === 'data_persistence');
  const storeSpacing = 7.4;
  const storeStartX = -((storeNodes.length - 1) * storeSpacing) / 2;
  storeNodes.forEach((n, idx) => {
    const x = storeStartX + idx * storeSpacing;
    positions.set(n.id, new THREE.Vector3(x, 0.0, 16.2));
  });

  // 4. App Modules (Middle Stadium Ring - evenly spaced elliptical circuit)
  const moduleNodes = nodes.filter((n) => n.layer === 'app_modules');
  const count = Math.max(1, moduleNodes.length);
  const rx = 14.2;
  const rz = 10.6;
  // Offset start angle slightly so nodes sit cleanly between north/south corridors
  const startAngle = -Math.PI * 0.78;
  moduleNodes.forEach((n, idx) => {
    const angle = startAngle + (idx / count) * Math.PI * 2;
    const x = Math.cos(angle) * rx;
    const z = Math.sin(angle) * rz;
    positions.set(n.id, new THREE.Vector3(Number(x.toFixed(2)), 0.15, Number(z.toFixed(2))));
  });

  return positions;
}

function drawBadgeCanvas(
  canvas: HTMLCanvasElement,
  node: ArchitectureNodeTelemetry,
  selected: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const palette = STATUS_COLORS[node.status] || STATUS_COLORS.healthy;

  // Crisp slate-dark architectural plaque
  ctx.fillStyle = selected ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 14, 26, 0.9)';
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 16);
  ctx.fill();

  ctx.lineWidth = selected ? 4 : 2.5;
  ctx.strokeStyle = selected ? '#38bdf8' : palette.css;
  ctx.stroke();

  // Status indicator bar on left edge
  ctx.fillStyle = palette.css;
  ctx.beginPath();
  ctx.roundRect(14, 16, 8, h - 32, 4);
  ctx.fill();

  // Node Short Name
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(node.shortLabel, 34, 38, w - 52);

  // Live telemetry line: RPM / Views / Load%
  const rpm = node.hitsLastMinute + node.clientViewsLastMinute;
  const metricText =
    node.status === 'disabled'
      ? 'LOCKED BY ADMIN'
      : `${rpm}/m  •  LOAD ${node.loadScore}%`;

  ctx.fillStyle = node.isOverloaded
    ? '#fca5a5'
    : node.isWeak
    ? '#fde68a'
    : '#94a3b8';
  ctx.font = '600 18px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(metricText, 34, 74, w - 52);
}

/**
 * Creates a multi-part procedural 3D architectural node tailored to its layer.
 * Follows clean PBR material conventions and zero allocations on frame tick.
 */
export function createArchitectureNodeMesh(
  node: ArchitectureNodeTelemetry,
  position: THREE.Vector3,
  maxAnisotropy: number
): Node3DVisualHandle {
  const group = new THREE.Group();
  group.position.copy(position);
  group.userData = { nodeId: node.id };

  const statusPalette = STATUS_COLORS[node.status] || STATUS_COLORS.healthy;
  const baseLayerColor = LAYER_BASE_COLORS[node.layer] || 0x10b981;

  // Shared materials owned by this node group (disposed cleanly on teardown)
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.3,
    metalness: 0.85,
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: baseLayerColor,
    emissive: statusPalette.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.65,
  });
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: statusPalette.main,
    emissive: statusPalette.emissive,
    emissiveIntensity: 1.0,
    roughness: 0.16,
    metalness: 0.35,
  });
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: statusPalette.main,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.4,
  });

  // Invisible raycast hit proxy cylinder covering the full footprint for reliable clicking
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 3.6, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.6;
  hitProxy.userData = { nodeId: node.id };
  group.add(hitProxy);

  // Layer-specific multi-part geometric architecture
  let towerTopY = 2.05;
  if (node.layer === 'api_gateway' || node.layer === 'realtime_engine') {
    const scale = node.id === 'core_api_gateway' ? 1.3 : 1.0;

    // 1. Octagonal pedestal plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * scale, 1.35 * scale, 0.34, 8), chassisMat);
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Stepped reactor collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.88 * scale, 1.05 * scale, 0.28, 8), trimMat);
    collar.position.y = 0.48;
    collar.castShadow = true;
    group.add(collar);

    // 3. Central energy core column
    const coreColumn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44 * scale, 0.52 * scale, 1.25 * scale, 16),
      accentMaterial
    );
    coreColumn.position.y = 1.12 * scale;
    coreColumn.castShadow = true;
    group.add(coreColumn);

    // 4. 4 vertical structural ribs around the reactor
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 1.15 * scale, 0.28 * scale), trimMat);
      rib.position.set(Math.cos(ang) * 0.68 * scale, 1.1 * scale, Math.sin(ang) * 0.68 * scale);
      rib.rotation.y = -ang;
      rib.castShadow = true;
      group.add(rib);
    }

    // 5. Crown platform
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * scale, 0.62 * scale, 0.22, 8), chassisMat);
    crown.position.y = 1.82 * scale;
    crown.castShadow = true;
    group.add(crown);

    towerTopY = 2.45 * scale;
  } else if (node.layer === 'client_ui') {
    // Client UI Portal Terminal (angled console + sleek screen frame + glowing display)
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 1.35), chassisMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.35), trimMat);
    neck.position.set(0, 0.56, -0.2);
    neck.castShadow = true;
    group.add(neck);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.18, 0.14), trimMat);
    frame.position.set(0, 1.18, -0.05);
    frame.rotation.x = -0.18;
    frame.castShadow = true;
    group.add(frame);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.96, 0.06), accentMaterial);
    screen.position.set(0, 1.18, 0.02);
    screen.rotation.x = -0.18;
    group.add(screen);

    towerTopY = 2.25;
  } else if (node.layer === 'data_persistence') {
    // Data Persistence Vault Silo (dual stacked canisters + armored dome + bridge cap)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.6), chassisMat);
    pad.position.y = 0.11;
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    [-0.5, 0.5].forEach((offsetX) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.28, 16), trimMat);
      silo.position.set(offsetX, 0.85, 0);
      silo.castShadow = true;
      group.add(silo);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 16), accentMaterial);
      band.position.set(offsetX, 1.05, 0);
      group.add(band);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        chassisMat
      );
      cap.position.set(offsetX, 1.49, 0);
      group.add(cap);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.38), chassisMat);
    bridge.position.set(0, 1.56, 0);
    group.add(bridge);

    towerTopY = 2.15;
  } else {
    // App Module Processor Tower (Hex pedestal + chamfered core + side heat-sink fins + top cap)
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.0, 0.24, 6), chassisMat);
    pedestal.position.y = 0.12;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    group.add(pedestal);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.18, 0.94), trimMat);
    chassis.position.y = 0.82;
    chassis.castShadow = true;
    group.add(chassis);

    // Side cooling fins
    [-0.6, 0.6].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.72), chassisMat);
      fin.position.set(fx, 0.8, 0);
      fin.castShadow = true;
      group.add(fin);
    });

    // Illuminated front telemetry blade
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.08), accentMaterial);
    blade.position.set(0, 0.82, 0.48);
    group.add(blade);

    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 6), chassisMat);
    topDeck.position.y = 1.49;
    topDeck.castShadow = true;
    group.add(topDeck);

    towerTopY = 2.02;
  }

  // Real-time 3 vertical telemetry meter bars mounted alongside the base (Load / Latency / Errors)
  const meterBars: THREE.Mesh[] = [];
  const barMaterials: THREE.MeshStandardMaterial[] = [];
  const barGeo = new THREE.BoxGeometry(0.14, 1.0, 0.14);
  for (let b = 0; b < 3; b++) {
    const bMat = new THREE.MeshStandardMaterial({
      color: b === 0 ? 0x10b981 : b === 1 ? 0x38bdf8 : 0xf43f5e,
      emissive: b === 0 ? 0x059669 : b === 1 ? 0x0284c7 : 0xe11d48,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.5,
    });
    const bar = new THREE.Mesh(barGeo, bMat);
    bar.position.set(-0.98 + b * 0.2, 0.22, 0.92);
    bar.scale.y = 0.12;
    bar.position.y = 0.14 + 0.06;
    group.add(bar);
    meterBars.push(bar);
    barMaterials.push(bMat);
  }

  // Floating rotating status crystal above structure
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMaterial);
  crystal.position.y = towerTopY;
  group.add(crystal);

  // Orbital ring around crystal
  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 32), ringMaterial);
  orbitalRing.position.y = towerTopY;
  orbitalRing.rotation.x = Math.PI * 0.36;
  group.add(orbitalRing);

  // Ground telemetry halo ring (highlights overloads & selection)
  const baseGlowRing = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.28, 36), ringMaterial);
  baseGlowRing.rotation.x = -Math.PI / 2;
  baseGlowRing.position.y = 0.025;
  group.add(baseGlowRing);

  // Weak-Node Pinpoint Diamond Beacon hovering cleanly higher above crystal (hidden unless weak/disabled)
  const weakBeacon = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 4), beaconMaterial);
  weakBeacon.position.y = towerTopY + 0.78;
  weakBeacon.rotation.x = Math.PI; // pointing downward cleanly toward weak module!
  weakBeacon.visible = node.isWeak;
  group.add(weakBeacon);

  // Crisp 3D Plaque Sprite directly above node
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 360;
  badgeCanvas.height = 104;
  drawBadgeCanvas(badgeCanvas, node, false);

  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  badgeTexture.anisotropy = Math.min(8, maxAnisotropy);
  badgeTexture.needsUpdate = true;

  const badgeMaterial = new THREE.SpriteMaterial({
    map: badgeTexture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const badgeSprite = new THREE.Sprite(badgeMaterial);
  badgeSprite.scale.set(3.2, 0.92, 1);
  badgeSprite.position.set(0, towerTopY + 1.22, 0);
  badgeSprite.renderOrder = 20;
  badgeSprite.userData = { nodeId: node.id };
  group.add(badgeSprite);

  const rpm = node.hitsLastMinute + node.clientViewsLastMinute;
  const sig = `${node.status}|${node.shortLabel}|${rpm}|${node.loadScore}|0`;

  return {
    nodeId: node.id,
    layer: node.layer,
    group,
    position: position.clone(),
    crystal,
    orbitalRing,
    baseGlowRing,
    weakBeacon,
    meterBars,
    accentMaterial,
    crystalMaterial,
    ringMaterial,
    beaconMaterial,
    barMaterials,
    badgeSprite,
    badgeTexture,
    badgeCanvas,
    lastBadgeSignature: sig,
    lastStatus: node.status,
    lastLoadScore: node.loadScore,
    lastIsWeak: node.isWeak,
    lastIsSelected: false,
    baseY: towerTopY,
  };
}

/**
 * Updates existing node visual handle in place without recreating geometry/materials.
 */
export function updateArchitectureNodeVisual(
  handle: Node3DVisualHandle,
  node: ArchitectureNodeTelemetry,
  selected: boolean
) {
  const palette = STATUS_COLORS[node.status] || STATUS_COLORS.healthy;

  handle.crystalMaterial.color.setHex(palette.main);
  handle.crystalMaterial.emissive.setHex(palette.emissive);
  handle.crystalMaterial.emissiveIntensity =
    node.status === 'overloaded' ? 1.75 : node.status === 'disabled' ? 0.25 : 1.05;

  handle.accentMaterial.emissive.setHex(palette.emissive);
  handle.accentMaterial.emissiveIntensity =
    node.status === 'disabled' ? 0.12 : node.isOverloaded ? 1.25 : 0.6;

  handle.ringMaterial.color.setHex(selected ? 0x38bdf8 : palette.main);
  handle.ringMaterial.opacity = selected ? 0.95 : node.isOverloaded ? 0.9 : node.status === 'disabled' ? 0.28 : 0.72;

  handle.weakBeacon.visible = node.isWeak;
  if (node.isWeak) {
    const beaconHex =
      node.weakSeverity === 'high' ? 0xef4444 : node.weakSeverity === 'medium' ? 0xf59e0b : 0xfbbf24;
    handle.beaconMaterial.color.setHex(beaconHex);
    handle.beaconMaterial.emissive.setHex(beaconHex);
  }

  // Update 3 real-time meter bars: [0]=Load Score, [1]=Latency ratio, [2]=Error rate
  const loadRatio = Math.max(0.08, Math.min(1.0, node.loadScore / 100));
  const latencyRatio = Math.max(0.08, Math.min(1.0, node.p95LatencyMs / 850));
  const errRatio = Math.max(0.06, Math.min(1.0, node.errorRatePct / 25));
  const ratios = [loadRatio, latencyRatio, errRatio];

  for (let i = 0; i < handle.meterBars.length; i++) {
    const bar = handle.meterBars[i];
    const h = ratios[i] * 1.1;
    bar.scale.y = h;
    bar.position.y = 0.14 + h * 0.5;
  }

  // Redraw canvas sprite only when rendered values or selection change
  const rpm = node.hitsLastMinute + node.clientViewsLastMinute;
  const sig = `${node.status}|${node.shortLabel}|${rpm}|${node.loadScore}|${selected ? 1 : 0}`;
  if (sig !== handle.lastBadgeSignature) {
    drawBadgeCanvas(handle.badgeCanvas, node, selected);
    handle.badgeTexture.needsUpdate = true;
    handle.lastBadgeSignature = sig;
  }

  handle.badgeSprite.scale.set(selected ? 3.55 : 3.2, selected ? 1.02 : 0.92, 1);
  handle.lastStatus = node.status;
  handle.lastLoadScore = node.loadScore;
  handle.lastIsWeak = node.isWeak;
  handle.lastIsSelected = selected;
}

export function disposeArchitectureNodeVisual(handle: Node3DVisualHandle) {
  handle.badgeTexture.dispose();
  handle.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      if ('geometry' in obj && obj.geometry) {
        obj.geometry.dispose();
      }
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    }
  });
}
