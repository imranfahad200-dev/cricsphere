import * as THREE from 'three';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  NodeHealthStatus,
} from '../../types/architecture';
import {
  LAYER_BOUNDARY_SPECS,
  STATUS_VISUAL_META,
  getNodeTrafficPerMin,
} from './architectureMeta';

export interface Node3DVisualHandle {
  nodeId: string;
  layer: ArchitectureLayer;
  group: THREE.Group;
  position: THREE.Vector3;
  crystal: THREE.Mesh;
  orbitalRing: THREE.Mesh;
  baseGlowRing: THREE.Mesh;
  alertRing: THREE.Mesh;
  weakBeacon: THREE.Mesh;
  loadColumn: THREE.Mesh;
  chassisMaterial: THREE.MeshStandardMaterial;
  trimMaterial: THREE.MeshStandardMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  crystalMaterial: THREE.MeshStandardMaterial;
  ringMaterial: THREE.MeshBasicMaterial;
  alertRingMaterial: THREE.MeshBasicMaterial;
  beaconMaterial: THREE.MeshStandardMaterial;
  loadColumnMaterial: THREE.MeshStandardMaterial;
  badgeSprite: THREE.Sprite;
  badgeMaterial: THREE.SpriteMaterial;
  badgeTexture: THREE.CanvasTexture;
  badgeCanvas: HTMLCanvasElement;
  lastBadgeSignature: string;
  lastStatus: NodeHealthStatus;
  lastLoadScore: number;
  lastIsWeak: boolean;
  lastIsOverloaded: boolean;
  lastIsSelected: boolean;
  baseY: number;
  dimFactor: number;
  pulseBoost: number;
}

export interface BoundaryZoneHandle {
  id: string;
  layer: ArchitectureLayer;
  group: THREE.Group;
  borderMaterial: THREE.MeshBasicMaterial;
  fillMaterial: THREE.MeshBasicMaterial;
  labelTexture: THREE.CanvasTexture;
  baseColorHex: number;
}

export interface TierLayoutResult {
  positions: Map<string, THREE.Vector3>;
  zoneBounds: Array<{
    id: string;
    layer: ArchitectureLayer;
    title: string;
    subtitle: string;
    centerX: number;
    centerZ: number;
    width: number;
    depth: number;
    y: number;
    colorHex: number;
    colorCss: string;
    nodeIds: string[];
  }>;
}

/**
 * Clean, easy-to-understand 5-tier stratified architecture layout.
 * Flows strictly North -> South:
 *   Row 1: Client UI
 *   Row 2: App Modules (balanced rows so zero crossing spaghetti)
 *   Row 3: API & Auth Core (left)  |  Real-Time Engine (right)
 *   Row 4: Data Stores
 */
export function computeArchitectureLayout(
  nodes: ArchitectureNodeTelemetry[]
): TierLayoutResult {
  const positions = new Map<string, THREE.Vector3>();
  const zoneBounds: TierLayoutResult['zoneBounds'] = [];

  const clientNodes = nodes.filter((n) => n.layer === 'client_ui');
  const moduleNodes = nodes.filter((n) => n.layer === 'app_modules');
  const apiNodes = nodes.filter((n) => n.layer === 'api_gateway');
  const rtNodes = nodes.filter((n) => n.layer === 'realtime_engine');
  const storeNodes = nodes.filter((n) => n.layer === 'data_persistence');

  // Helper to lay out a horizontal row centered at xOffset
  const layoutRow = (
    list: ArchitectureNodeTelemetry[],
    z: number,
    y: number,
    spacing: number,
    xOffset = 0
  ) => {
    const startX = xOffset - ((list.length - 1) * spacing) / 2;
    list.forEach((n, idx) => {
      positions.set(n.id, new THREE.Vector3(Number((startX + idx * spacing).toFixed(2)), y, z));
    });
  };

  // Tier 1: Client UI (North)
  if (clientNodes.length > 0) {
    const spacing = 6.0;
    layoutRow(clientNodes, -15.5, 0.2, spacing);
    const width = Math.max(11.5, (clientNodes.length - 1) * spacing + 7.2);
    const spec = LAYER_BOUNDARY_SPECS.client_ui;
    zoneBounds.push({
      id: 'zone_client_ui',
      layer: 'client_ui',
      title: '01 · CLIENT UI',
      subtitle: 'User screens & input boundary',
      centerX: 0,
      centerZ: -15.5,
      width,
      depth: 5.4,
      y: 0.02,
      colorHex: spec.colorHex,
      colorCss: spec.colorCss,
      nodeIds: clientNodes.map((n) => n.id),
    });
  }

  // Tier 2: App Modules (Split into 2 clean horizontal sub-rows when > 5 so spacing stays airy)
  if (moduleNodes.length > 0) {
    const spacing = 5.9;
    if (moduleNodes.length <= 5) {
      layoutRow(moduleNodes, -6.2, 0.2, spacing);
      const width = Math.max(14, (moduleNodes.length - 1) * spacing + 7.2);
      const spec = LAYER_BOUNDARY_SPECS.app_modules;
      zoneBounds.push({
        id: 'zone_app_modules',
        layer: 'app_modules',
        title: '02 · APP MODULES',
        subtitle: 'Feature boundaries & RBAC controls',
        centerX: 0,
        centerZ: -6.2,
        width,
        depth: 5.6,
        y: 0.02,
        colorHex: spec.colorHex,
        colorCss: spec.colorCss,
        nodeIds: moduleNodes.map((n) => n.id),
      });
    } else {
      const splitIdx = Math.ceil(moduleNodes.length / 2);
      const topRow = moduleNodes.slice(0, splitIdx);
      const bottomRow = moduleNodes.slice(splitIdx);
      layoutRow(topRow, -8.4, 0.2, spacing);
      layoutRow(bottomRow, -3.2, 0.2, spacing);
      const maxCols = Math.max(topRow.length, bottomRow.length);
      const width = Math.max(16, (maxCols - 1) * spacing + 7.4);
      const spec = LAYER_BOUNDARY_SPECS.app_modules;
      zoneBounds.push({
        id: 'zone_app_modules',
        layer: 'app_modules',
        title: '02 · APP MODULES',
        subtitle: 'Feature boundaries & RBAC controls',
        centerX: 0,
        centerZ: -5.8,
        width,
        depth: 10.6,
        y: 0.02,
        colorHex: spec.colorHex,
        colorCss: spec.colorCss,
        nodeIds: moduleNodes.map((n) => n.id),
      });
    }
  }

  // Tier 3 & 4: Core Row — API & Auth (Left) | Real-Time Engine (Right)
  const coreZ = 5.4;
  if (apiNodes.length > 0 && rtNodes.length > 0) {
    const apiSpacing = 6.2;
    const rtSpacing = 6.2;
    const apiWidth = Math.max(7.6, (apiNodes.length - 1) * apiSpacing + 6.4);
    const rtWidth = Math.max(7.6, (rtNodes.length - 1) * rtSpacing + 6.4);
    const gap = 3.2;
    const totalW = apiWidth + gap + rtWidth;
    const apiCenterX = -totalW / 2 + apiWidth / 2;
    const rtCenterX = totalW / 2 - rtWidth / 2;

    layoutRow(apiNodes, coreZ, 0.35, apiSpacing, apiCenterX);
    layoutRow(rtNodes, coreZ, 0.35, rtSpacing, rtCenterX);

    const apiSpec = LAYER_BOUNDARY_SPECS.api_gateway;
    zoneBounds.push({
      id: 'zone_api_gateway',
      layer: 'api_gateway',
      title: '03 · API & AUTH CORE',
      subtitle: 'Gateway, sessions & security',
      centerX: apiCenterX,
      centerZ: coreZ,
      width: apiWidth,
      depth: 5.8,
      y: 0.06,
      colorHex: apiSpec.colorHex,
      colorCss: apiSpec.colorCss,
      nodeIds: apiNodes.map((n) => n.id),
    });

    const rtSpec = LAYER_BOUNDARY_SPECS.realtime_engine;
    zoneBounds.push({
      id: 'zone_realtime_engine',
      layer: 'realtime_engine',
      title: '04 · REAL-TIME ENGINE',
      subtitle: 'Live WebSocket push channels',
      centerX: rtCenterX,
      centerZ: coreZ,
      width: rtWidth,
      depth: 5.8,
      y: 0.06,
      colorHex: rtSpec.colorHex,
      colorCss: rtSpec.colorCss,
      nodeIds: rtNodes.map((n) => n.id),
    });
  } else {
    if (apiNodes.length > 0) {
      layoutRow(apiNodes, coreZ, 0.35, 6.2);
      const spec = LAYER_BOUNDARY_SPECS.api_gateway;
      zoneBounds.push({
        id: 'zone_api_gateway',
        layer: 'api_gateway',
        title: '03 · API & AUTH CORE',
        subtitle: 'Gateway, sessions & security',
        centerX: 0,
        centerZ: coreZ,
        width: Math.max(10.5, (apiNodes.length - 1) * 6.2 + 6.8),
        depth: 5.8,
        y: 0.06,
        colorHex: spec.colorHex,
        colorCss: spec.colorCss,
        nodeIds: apiNodes.map((n) => n.id),
      });
    }
    if (rtNodes.length > 0) {
      layoutRow(rtNodes, coreZ, 0.35, 6.2);
      const spec = LAYER_BOUNDARY_SPECS.realtime_engine;
      zoneBounds.push({
        id: 'zone_realtime_engine',
        layer: 'realtime_engine',
        title: '04 · REAL-TIME ENGINE',
        subtitle: 'Live WebSocket push channels',
        centerX: 0,
        centerZ: coreZ,
        width: Math.max(10.5, (rtNodes.length - 1) * 6.2 + 6.8),
        depth: 5.8,
        y: 0.06,
        colorHex: spec.colorHex,
        colorCss: spec.colorCss,
        nodeIds: rtNodes.map((n) => n.id),
      });
    }
  }

  // Tier 5: Data Persistence (South)
  if (storeNodes.length > 0) {
    const spacing = 6.6;
    layoutRow(storeNodes, 14.4, 0.2, spacing);
    const width = Math.max(12, (storeNodes.length - 1) * spacing + 7.4);
    const spec = LAYER_BOUNDARY_SPECS.data_persistence;
    zoneBounds.push({
      id: 'zone_data_persistence',
      layer: 'data_persistence',
      title: '05 · DATA STORES',
      subtitle: 'Persistent storage & audit vault',
      centerX: 0,
      centerZ: 14.4,
      width,
      depth: 5.5,
      y: 0.02,
      colorHex: spec.colorHex,
      colorCss: spec.colorCss,
      nodeIds: storeNodes.map((n) => n.id),
    });
  }

  return { positions, zoneBounds };
}

function drawZoneLabelCanvas(title: string, subtitle: string, colorCss: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle dark slate backing strip for effortless contrast
  ctx.fillStyle = 'rgba(7, 13, 26, 0.86)';
  ctx.beginPath();
  ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 12);
  ctx.fill();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colorCss;
  ctx.stroke();

  ctx.fillStyle = colorCss;
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 30, 38);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 30, 68);

  return canvas;
}

export function createBoundaryZoneMesh(
  zone: TierLayoutResult['zoneBounds'][number],
  maxAnisotropy: number
): BoundaryZoneHandle {
  const group = new THREE.Group();
  group.position.set(zone.centerX, zone.y, zone.centerZ);

  // Soft translucent floor deck defining the working boundary
  const fillMaterial = new THREE.MeshBasicMaterial({
    color: zone.colorHex,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const padGeo = new THREE.PlaneGeometry(zone.width, zone.depth);
  const pad = new THREE.Mesh(padGeo, fillMaterial);
  pad.rotation.x = -Math.PI / 2;
  group.add(pad);

  // Crisp glowing perimeter rails (4 slim bars forming a distinct boundary rectangle)
  const borderMaterial = new THREE.MeshBasicMaterial({
    color: zone.colorHex,
    transparent: true,
    opacity: 0.68,
  });
  const railThickness = 0.09;
  const railHeight = 0.05;

  const frontRail = new THREE.Mesh(
    new THREE.BoxGeometry(zone.width, railHeight, railThickness),
    borderMaterial
  );
  frontRail.position.set(0, 0.025, zone.depth / 2);
  group.add(frontRail);

  const backRail = new THREE.Mesh(
    new THREE.BoxGeometry(zone.width, railHeight, railThickness),
    borderMaterial
  );
  backRail.position.set(0, 0.025, -zone.depth / 2);
  group.add(backRail);

  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThickness, railHeight, zone.depth),
    borderMaterial
  );
  leftRail.position.set(-zone.width / 2, 0.025, 0);
  group.add(leftRail);

  const rightRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThickness, railHeight, zone.depth),
    borderMaterial
  );
  rightRail.position.set(zone.width / 2, 0.025, 0);
  group.add(rightRail);

  // Subtle corner posts so the boundary reads cleanly from 3/4 view
  const cornerGeo = new THREE.BoxGeometry(0.18, 0.28, 0.18);
  const corners: Array<[number, number]> = [
    [-zone.width / 2, -zone.depth / 2],
    [zone.width / 2, -zone.depth / 2],
    [-zone.width / 2, zone.depth / 2],
    [zone.width / 2, zone.depth / 2],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(cornerGeo, borderMaterial);
    post.position.set(cx, 0.14, cz);
    group.add(post);
  }

  // Flat readable floor label mounted at the front-left edge of the zone
  const labelCanvas = drawZoneLabelCanvas(zone.title, zone.subtitle, zone.colorCss);
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = Math.min(8, maxAnisotropy);
  labelTexture.needsUpdate = true;

  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTexture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const labelWidth = Math.min(7.2, zone.width * 0.62);
  const labelHeight = labelWidth * (96 / 640);
  const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(labelWidth, labelHeight), labelMat);
  labelPlane.rotation.x = -Math.PI / 2;
  labelPlane.position.set(-zone.width / 2 + labelWidth / 2 + 0.35, 0.045, zone.depth / 2 - labelHeight / 2 - 0.18);
  group.add(labelPlane);

  return {
    id: zone.id,
    layer: zone.layer,
    group,
    borderMaterial,
    fillMaterial,
    labelTexture,
    baseColorHex: zone.colorHex,
  };
}

export function disposeBoundaryZone(zone: BoundaryZoneHandle) {
  zone.labelTexture.dispose();
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  zone.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      const m = obj.material;
      if (Array.isArray(m)) {
        m.forEach((mat) => {
          if (!seenMat.has(mat)) {
            seenMat.add(mat);
            mat.dispose();
          }
        });
      } else if (m && !seenMat.has(m)) {
        seenMat.add(m);
        m.dispose();
      }
    }
  });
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

  const statusMeta = STATUS_VISUAL_META[node.status] || STATUS_VISUAL_META.healthy;
  const accentCss = selected ? '#38bdf8' : statusMeta.textCss;

  // High-contrast crisp plaque
  ctx.fillStyle = selected
    ? 'rgba(15, 23, 42, 0.98)'
    : node.isOverloaded
    ? 'rgba(42, 10, 18, 0.96)'
    : node.isWeak
    ? 'rgba(38, 24, 6, 0.96)'
    : 'rgba(11, 19, 36, 0.94)';
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 16);
  ctx.fill();

  ctx.lineWidth = selected ? 4.5 : node.isOverloaded || node.isWeak ? 3.5 : 2.5;
  ctx.strokeStyle = accentCss;
  ctx.stroke();

  // Top row: Node Short Name + Right Status Tag
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(node.shortLabel, 24, 38, w - 148);

  // Status tag pill on plaque right
  const tagText = statusMeta.shortLabel;
  ctx.font = '800 16px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const tagW = Math.max(66, ctx.measureText(tagText).width + 20);
  const tagX = w - 22 - tagW;
  ctx.fillStyle =
    node.status === 'overloaded'
      ? '#dc2626'
      : node.status === 'weak'
      ? '#d97706'
      : node.status === 'busy'
      ? '#0284c7'
      : node.status === 'disabled'
      ? '#475569'
      : '#059669';
  ctx.beginPath();
  ctx.roundRect(tagX, 20, tagW, 32, 8);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(tagText, tagX + tagW / 2, 37);

  // Middle row: Load progress bar
  const barX = 24;
  const barY = 66;
  const barW = w - 48;
  const barH = 12;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fill();

  const loadPct = node.status === 'disabled' ? 0 : Math.max(4, Math.min(100, node.loadScore));
  if (loadPct > 0) {
    ctx.fillStyle = statusMeta.textCss;
    ctx.beginPath();
    ctx.roundRect(barX, barY, (barW * loadPct) / 100, barH, 6);
    ctx.fill();
  }

  // Bottom row: Crisp live metrics
  const rpm = getNodeTrafficPerMin(node);
  ctx.textAlign = 'left';
  ctx.fillStyle = node.isOverloaded ? '#fecaca' : node.isWeak ? '#fde68a' : '#cbd5e1';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const metricLine =
    node.status === 'disabled'
      ? 'LOCKED · Admin Control'
      : `${rpm}/m  ·  LOAD ${node.loadScore}%  ·  ${node.avgLatencyMs}ms`;
  ctx.fillText(metricLine, 24, 100, w - 48);
}

/**
 * Creates a clean, bright, high-contrast procedural 3D architectural node tailored to its layer.
 * Distinct silhouettes make layer boundaries immediately recognizable at a glance.
 */
export function createArchitectureNodeMesh(
  node: ArchitectureNodeTelemetry,
  position: THREE.Vector3,
  maxAnisotropy: number
): Node3DVisualHandle {
  const group = new THREE.Group();
  group.position.copy(position);
  group.userData = { nodeId: node.id };

  const statusMeta = STATUS_VISUAL_META[node.status] || STATUS_VISUAL_META.healthy;
  const layerSpec = LAYER_BOUNDARY_SPECS[node.layer] || LAYER_BOUNDARY_SPECS.app_modules;

  // Higher-contrast brushed graphite/slate chassis so nodes stand out clearly from the floor
  const chassisMaterial = new THREE.MeshStandardMaterial({
    color: 0x243247,
    roughness: 0.45,
    metalness: 0.55,
    transparent: true,
    opacity: 1,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.3,
    metalness: 0.78,
    transparent: true,
    opacity: 1,
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: layerSpec.colorHex,
    emissive: statusMeta.emissiveHex,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.45,
    transparent: true,
    opacity: 1,
  });
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: statusMeta.colorHex,
    emissive: statusMeta.emissiveHex,
    emissiveIntensity: 1.15,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 1,
  });
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: statusMeta.colorHex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const alertRingMaterial = new THREE.MeshBasicMaterial({
    color: node.isOverloaded ? 0xef4444 : 0xf59e0b,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 1,
  });
  const loadColumnMaterial = new THREE.MeshStandardMaterial({
    color: statusMeta.colorHex,
    emissive: statusMeta.emissiveHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 1,
  });

  // Invisible raycast hit proxy for effortless clicking
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 4.2, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.9;
  hitProxy.userData = { nodeId: node.id };
  group.add(hitProxy);

  let towerTopY = 2.1;

  if (node.layer === 'api_gateway') {
    const scale = node.id === 'core_api_gateway' ? 1.24 : 1.02;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22 * scale, 1.4 * scale, 0.28, 8), chassisMaterial);
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5 * scale, 0.58 * scale, 1.25 * scale, 16),
      accentMaterial
    );
    core.position.y = 0.88 * scale;
    core.castShadow = true;
    group.add(core);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.86 * scale, 0.11 * scale, 10, 24, Math.PI),
      trimMaterial
    );
    arch.position.y = 0.38 * scale;
    arch.castShadow = true;
    group.add(arch);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.76 * scale, 0.64 * scale, 0.2, 8), chassisMaterial);
    cap.position.y = 1.56 * scale;
    group.add(cap);

    towerTopY = 2.18 * scale;
  } else if (node.layer === 'realtime_engine') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.26, 12), chassisMaterial);
    base.position.y = 0.13;
    base.castShadow = true;
    group.add(base);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 12), trimMaterial);
    mast.position.y = 0.9;
    mast.castShadow = true;
    group.add(mast);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.16, 18), accentMaterial);
    collar.position.y = 0.95;
    group.add(collar);

    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.28, 0.26, 18),
      chassisMaterial
    );
    dish.position.y = 1.48;
    group.add(dish);

    towerTopY = 2.15;
  } else if (node.layer === 'client_ui') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.35), chassisMaterial);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.28), trimMaterial);
    neck.position.set(0, 0.44, -0.18);
    group.add(neck);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.16, 0.16), trimMaterial);
    frame.position.set(0, 1.06, -0.04);
    frame.rotation.x = -0.18;
    frame.castShadow = true;
    group.add(frame);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.92, 0.06), accentMaterial);
    screen.position.set(0, 1.06, 0.03);
    screen.rotation.x = -0.18;
    group.add(screen);

    towerTopY = 2.08;
  } else if (node.layer === 'data_persistence') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.55), chassisMaterial);
    pad.position.y = 0.11;
    pad.castShadow = true;
    group.add(pad);

    [-0.52, 0.52].forEach((offsetX) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.18, 16), trimMaterial);
      silo.position.set(offsetX, 0.78, 0);
      silo.castShadow = true;
      group.add(silo);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 16), accentMaterial);
      band.position.set(offsetX, 0.96, 0);
      group.add(band);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        chassisMaterial
      );
      cap.position.set(offsetX, 1.37, 0);
      group.add(cap);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.36), chassisMaterial);
    bridge.position.set(0, 1.44, 0);
    group.add(bridge);

    towerTopY = 2.02;
  } else {
    // App Module Hex Hub
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.24, 6), chassisMaterial);
    pad.position.y = 0.12;
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.04, 1.0), trimMaterial);
    body.position.y = 0.72;
    body.castShadow = true;
    group.add(body);

    const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.72, 0.08), accentMaterial);
    frontFace.position.set(0, 0.72, 0.51);
    group.add(frontFace);

    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.16, 6), chassisMaterial);
    topDeck.position.y = 1.32;
    group.add(topDeck);

    towerTopY = 1.88;
  }

  // Physical side Load Column (instant visual height gauge of node load 0..100%)
  const loadBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.26, 0.22), chassisMaterial);
  loadBack.position.set(1.18, 0.65, 0.42);
  group.add(loadBack);

  const loadColumn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), loadColumnMaterial);
  const initRatio = Math.max(0.1, Math.min(1, node.loadScore / 100));
  loadColumn.scale.y = initRatio * 1.16;
  loadColumn.position.set(1.18, 0.09 + (initRatio * 1.16) / 2, 0.5);
  group.add(loadColumn);

  // Floating status crystal + orbital ring
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMaterial);
  crystal.position.y = towerTopY;
  group.add(crystal);

  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.036, 10, 28), ringMaterial);
  orbitalRing.position.y = towerTopY;
  orbitalRing.rotation.x = Math.PI * 0.36;
  group.add(orbitalRing);

  // Base footprint halo ring
  const baseGlowRing = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.4, 36), ringMaterial);
  baseGlowRing.rotation.x = -Math.PI / 2;
  baseGlowRing.position.y = 0.03;
  group.add(baseGlowRing);

  // Dedicated outer alert ring for Weak / Overloaded visibility
  const alertRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.72, 36), alertRingMaterial);
  alertRing.rotation.x = -Math.PI / 2;
  alertRing.position.y = 0.035;
  alertRing.visible = node.isOverloaded || node.isWeak;
  group.add(alertRing);

  // Downward alert diamond beacon hovering over weak / overloaded nodes
  const weakBeacon = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 4), beaconMaterial);
  weakBeacon.position.y = towerTopY + 0.72;
  weakBeacon.rotation.x = Math.PI;
  weakBeacon.visible = node.isWeak || node.isOverloaded;
  group.add(weakBeacon);

  // High-contrast 2D Plaque Sprite
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 400;
  badgeCanvas.height = 126;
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
    opacity: 1,
  });
  const badgeSprite = new THREE.Sprite(badgeMaterial);
  badgeSprite.scale.set(3.65, 1.15, 1);
  badgeSprite.position.set(0, towerTopY + 1.24, 0);
  badgeSprite.renderOrder = 25;
  badgeSprite.userData = { nodeId: node.id };
  group.add(badgeSprite);

  const rpm = getNodeTrafficPerMin(node);
  const sig = `${node.status}|${node.shortLabel}|${rpm}|${node.loadScore}|${node.avgLatencyMs}|0`;

  return {
    nodeId: node.id,
    layer: node.layer,
    group,
    position: position.clone(),
    crystal,
    orbitalRing,
    baseGlowRing,
    alertRing,
    weakBeacon,
    loadColumn,
    chassisMaterial,
    trimMaterial,
    accentMaterial,
    crystalMaterial,
    ringMaterial,
    alertRingMaterial,
    beaconMaterial,
    loadColumnMaterial,
    badgeSprite,
    badgeMaterial,
    badgeTexture,
    badgeCanvas,
    lastBadgeSignature: sig,
    lastStatus: node.status,
    lastLoadScore: node.loadScore,
    lastIsWeak: node.isWeak,
    lastIsOverloaded: node.isOverloaded,
    lastIsSelected: false,
    baseY: towerTopY,
    dimFactor: 1,
    pulseBoost: 0,
  };
}

export function updateArchitectureNodeVisual(
  handle: Node3DVisualHandle,
  node: ArchitectureNodeTelemetry,
  selected: boolean
) {
  const statusMeta = STATUS_VISUAL_META[node.status] || STATUS_VISUAL_META.healthy;

  handle.crystalMaterial.color.setHex(statusMeta.colorHex);
  handle.crystalMaterial.emissive.setHex(statusMeta.emissiveHex);
  handle.crystalMaterial.emissiveIntensity =
    node.status === 'overloaded' ? 1.85 : node.status === 'disabled' ? 0.2 : 1.15;

  handle.accentMaterial.emissive.setHex(statusMeta.emissiveHex);
  handle.accentMaterial.emissiveIntensity =
    node.status === 'disabled' ? 0.15 : node.isOverloaded ? 1.35 : 0.72;

  handle.ringMaterial.color.setHex(selected ? 0x38bdf8 : statusMeta.colorHex);

  const showAlert = node.isOverloaded || node.isWeak;
  handle.alertRing.visible = showAlert;
  handle.weakBeacon.visible = showAlert;
  if (showAlert) {
    const alertHex = node.isOverloaded
      ? 0xef4444
      : node.weakSeverity === 'high'
      ? 0xf43f5e
      : 0xf59e0b;
    handle.alertRingMaterial.color.setHex(alertHex);
    handle.beaconMaterial.color.setHex(alertHex);
    handle.beaconMaterial.emissive.setHex(alertHex);
  }

  // Update vertical side Load Gauge column
  const ratio = node.status === 'disabled' ? 0.06 : Math.max(0.08, Math.min(1, node.loadScore / 100));
  const colH = ratio * 1.16;
  handle.loadColumn.scale.y = colH;
  handle.loadColumn.position.y = 0.09 + colH * 0.5;
  handle.loadColumnMaterial.color.setHex(statusMeta.colorHex);
  handle.loadColumnMaterial.emissive.setHex(statusMeta.emissiveHex);

  // Redraw sprite plaque only when state changes
  const rpm = getNodeTrafficPerMin(node);
  const sig = `${node.status}|${node.shortLabel}|${rpm}|${node.loadScore}|${node.avgLatencyMs}|${selected ? 1 : 0}`;
  if (sig !== handle.lastBadgeSignature) {
    drawBadgeCanvas(handle.badgeCanvas, node, selected);
    handle.badgeTexture.needsUpdate = true;
    handle.lastBadgeSignature = sig;
  }

  handle.badgeSprite.scale.set(selected ? 4.05 : 3.65, selected ? 1.28 : 1.15, 1);
  handle.lastStatus = node.status;
  handle.lastLoadScore = node.loadScore;
  handle.lastIsWeak = node.isWeak;
  handle.lastIsOverloaded = node.isOverloaded;
  handle.lastIsSelected = selected;
}

export function applyNodeDimOpacity(handle: Node3DVisualHandle, opacity: number) {
  handle.dimFactor = opacity;
  handle.chassisMaterial.opacity = opacity;
  handle.trimMaterial.opacity = opacity;
  handle.accentMaterial.opacity = opacity;
  handle.crystalMaterial.opacity = opacity;
  handle.loadColumnMaterial.opacity = opacity;
  handle.badgeMaterial.opacity = Math.max(0.22, opacity);
  handle.ringMaterial.opacity = (handle.lastIsSelected ? 0.96 : 0.8) * opacity;
  handle.alertRingMaterial.opacity = 0.9 * opacity;
  handle.beaconMaterial.opacity = opacity;
}

export function disposeArchitectureNodeVisual(handle: Node3DVisualHandle) {
  handle.badgeTexture.dispose();
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  handle.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      if ('geometry' in obj && obj.geometry && !seenGeo.has(obj.geometry)) {
        seenGeo.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if (!seenMat.has(m)) {
            seenMat.add(m);
            m.dispose();
          }
        });
      } else if (mat && !seenMat.has(mat)) {
        seenMat.add(mat);
        mat.dispose();
      }
    }
  });
}
