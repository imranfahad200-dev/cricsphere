import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  ArchitectureLayer,
  ArchitectureNodeTelemetry,
  ArchitectureTelemetrySnapshot,
  ArchitectureWorkflowEdge,
} from '../../types/architecture';
import {
  applyNodeDimOpacity,
  computeArchitectureLayout,
  createArchitectureNodeMesh,
  createBoundaryZoneMesh,
  disposeArchitectureNodeVisual,
  disposeBoundaryZone,
  updateArchitectureNodeVisual,
  type BoundaryZoneHandle,
  type Node3DVisualHandle,
} from './architectureModels';
import { getNodeBoundaryDetails, getNodeTrafficPerMin, STATUS_VISUAL_META } from './architectureMeta';

export type CameraPreset = 'overview' | 'core' | 'top' | 'overloads' | 'weak';

interface Architecture3DCanvasProps {
  snapshot: ArchitectureTelemetrySnapshot | null;
  selectedNodeId: string | null;
  layerFilter: ArchitectureLayer | 'all';
  onlyIssuesMode: boolean;
  isolateConnections?: boolean;
  autoOrbit: boolean;
  cameraPreset: CameraPreset;
  presetTriggerToken?: number;
  focusRequestToken: number;
  onSelectNode: (nodeId: string | null) => void;
}

interface EdgeVisualRecord {
  edgeId: string;
  from: string;
  to: string;
  label: string;
  curve: THREE.CatmullRomCurve3;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  packetsPerMin: number;
  active: boolean;
  stress: ArchitectureWorkflowEdge['stress'];
}

interface PacketInstanceSlot {
  progress: number;
}

const EDGE_STRESS_COLORS: Record<
  ArchitectureWorkflowEdge['stress'],
  { color: number; emissive: number; baseOpacity: number }
> = {
  normal: { color: 0x38bdf8, emissive: 0x0284c7, baseOpacity: 0.56 },
  heavy: { color: 0xf59e0b, emissive: 0xd97706, baseOpacity: 0.84 },
  overloaded: { color: 0xef4444, emissive: 0xdc2626, baseOpacity: 0.96 },
  error: { color: 0xf43f5e, emissive: 0xe11d48, baseOpacity: 0.96 },
};

const MAX_PACKETS = 180;

// Pre-allocated math helpers outside frame loop (zero per-frame GC)
const _dummyMatrix = new THREE.Matrix4();
const _hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
const _tempPos = new THREE.Vector3();
const _tempScale = new THREE.Vector3();
const _tempColor = new THREE.Color();

export const Architecture3DCanvas: React.FC<Architecture3DCanvasProps> = ({
  snapshot,
  selectedNodeId,
  layerFilter,
  onlyIssuesMode,
  isolateConnections = true,
  autoOrbit,
  cameraPreset,
  presetTriggerToken = 0,
  focusRequestToken,
  onSelectNode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    node: ArchitectureNodeTelemetry;
    x: number;
    y: number;
  } | null>(null);

  const snapshotRef = useRef<ArchitectureTelemetrySnapshot | null>(snapshot);
  const selectedNodeIdRef = useRef<string | null>(selectedNodeId);
  const hoveredNodeIdRef = useRef<string | null>(null);
  const layerFilterRef = useRef<ArchitectureLayer | 'all'>(layerFilter);
  const onlyIssuesModeRef = useRef<boolean>(onlyIssuesMode);
  const isolateConnectionsRef = useRef<boolean>(isolateConnections);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const onSelectNodeRef = useRef(onSelectNode);
  const seenEventIdsRef = useRef<Set<string>>(new Set());

  snapshotRef.current = snapshot;
  selectedNodeIdRef.current = selectedNodeId;
  layerFilterRef.current = layerFilter;
  onlyIssuesModeRef.current = onlyIssuesMode;
  isolateConnectionsRef.current = isolateConnections;
  autoOrbitRef.current = autoOrbit;
  onSelectNodeRef.current = onSelectNode;

  const sceneSyncRef = useRef<{
    syncSnapshot: (snap: ArchitectureTelemetrySnapshot) => void;
    applyVisibilityAndHighlight: () => void;
    focusOnNode: (nodeId: string) => void;
    applyCameraPreset: (preset: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // Detect software WebGL via renderer string
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (probe) {
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        probe.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      isSoftwareGl = false;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Scene with deep readable slate-navy studio backdrop
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09111f);
    scene.fog = new THREE.FogExp2(0x09111f, 0.0085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Balanced 3-point warm/cool lighting so metallic towers pop clearly
    const hemiLight = new THREE.HemisphereLight(0xbfe0ff, 0x1e293b, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.3);
    keyLight.position.set(20, 32, 22);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 90;
      keyLight.shadow.camera.left = -32;
      keyLight.shadow.camera.right = 32;
      keyLight.shadow.camera.top = 32;
      keyLight.shadow.camera.bottom = -32;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rimLight.position.set(-22, 16, -24);
    scene.add(rimLight);

    // Elevated crisp architectural camera looking North -> South
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 180);
    camera.position.set(0, 26, 35);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.minDistance = 8.5;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.14;
    controls.target.set(0, 0.6, -1.0);

    const desiredCamPos = new THREE.Vector3().copy(camera.position);
    const desiredTarget = new THREE.Vector3().copy(controls.target);
    let isTweeningCamera = false;

    const cancelCameraTween = () => {
      isTweeningCamera = false;
    };
    controls.addEventListener('start', cancelCameraTween);

    // Sleek studio floor with subtle architectural grid
    const floorGroup = new THREE.Group();
    const baseFloorMat = new THREE.MeshStandardMaterial({
      color: 0x0c1628,
      roughness: 0.85,
      metalness: 0.18,
    });
    const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), baseFloorMat);
    baseFloor.rotation.x = -Math.PI / 2;
    baseFloor.position.y = -0.06;
    baseFloor.receiveShadow = true;
    floorGroup.add(baseFloor);

    const floorGrid = new THREE.GridHelper(72, 36, 0x1e3a5f, 0x112036);
    floorGrid.position.y = -0.02;
    floorGroup.add(floorGrid);
    scene.add(floorGroup);

    const zonesGroup = new THREE.Group();
    const edgesGroup = new THREE.Group();
    const nodesGroup = new THREE.Group();
    scene.add(zonesGroup);
    scene.add(edgesGroup);
    scene.add(nodesGroup);

    const zoneHandles = new Map<string, BoundaryZoneHandle>();
    const nodeHandles = new Map<string, Node3DVisualHandle>();
    const edgeRecords: EdgeVisualRecord[] = [];
    const raycastTargets: THREE.Object3D[] = [];

    // Instanced real-time user-flow packets
    const packetGeo = new THREE.SphereGeometry(0.19, 10, 10);
    const packetMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, MAX_PACKETS);
    packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    packetMesh.frustumCulled = false;
    scene.add(packetMesh);

    const packetSlots: PacketInstanceSlot[] = Array.from({ length: MAX_PACKETS }, (_, i) => ({
      progress: (i / MAX_PACKETS) % 1,
    }));

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const clearZones = () => {
      for (const z of zoneHandles.values()) {
        zonesGroup.remove(z.group);
        disposeBoundaryZone(z);
      }
      zoneHandles.clear();
    };

    const rebuildEdges = (
      snap: ArchitectureTelemetrySnapshot,
      layoutPositions: Map<string, THREE.Vector3>
    ) => {
      for (const rec of edgeRecords) {
        edgesGroup.remove(rec.mesh);
        rec.mesh.geometry.dispose();
        rec.material.dispose();
      }
      edgeRecords.length = 0;

      const tubularSegments = isSoftwareGl ? 16 : 28;
      const radialSegments = isSoftwareGl ? 5 : 8;

      for (const edge of snap.edges) {
        const fromPos = layoutPositions.get(edge.from);
        const toPos = layoutPositions.get(edge.to);
        if (!fromPos || !toPos) continue;

        const startPt = new THREE.Vector3(fromPos.x, fromPos.y + 0.55, fromPos.z);
        const endPt = new THREE.Vector3(toPos.x, toPos.y + 0.55, toPos.z);

        const dist = startPt.distanceTo(endPt);
        const isSameRow = Math.abs(startPt.z - endPt.z) < 2.2;
        const arcLift = isSameRow
          ? Math.min(2.6, Math.max(1.1, dist * 0.16))
          : Math.min(2.9, Math.max(0.8, dist * 0.1));

        const ctrl1 = new THREE.Vector3(
          THREE.MathUtils.lerp(startPt.x, endPt.x, 0.32),
          Math.max(startPt.y, endPt.y) + arcLift,
          THREE.MathUtils.lerp(startPt.z, endPt.z, 0.32)
        );
        const ctrl2 = new THREE.Vector3(
          THREE.MathUtils.lerp(startPt.x, endPt.x, 0.68),
          Math.max(startPt.y, endPt.y) + arcLift,
          THREE.MathUtils.lerp(startPt.z, endPt.z, 0.68)
        );

        const curve = new THREE.CatmullRomCurve3([startPt, ctrl1, ctrl2, endPt]);

        const tubeRadius =
          edge.stress === 'overloaded' || edge.stress === 'error'
            ? 0.095
            : edge.stress === 'heavy'
            ? 0.075
            : edge.active
            ? 0.062
            : 0.042;
        const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, false);
        const palette = EDGE_STRESS_COLORS[edge.stress] || EDGE_STRESS_COLORS.normal;
        const tubeMat = new THREE.MeshStandardMaterial({
          color: palette.color,
          emissive: palette.emissive,
          emissiveIntensity: edge.active ? 1.05 : 0.35,
          transparent: true,
          opacity: edge.active ? palette.baseOpacity : 0.25,
          roughness: 0.25,
          metalness: 0.25,
        });

        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        edgesGroup.add(tubeMesh);

        edgeRecords.push({
          edgeId: edge.id,
          from: edge.from,
          to: edge.to,
          label: edge.label,
          curve,
          mesh: tubeMesh,
          material: tubeMat,
          packetsPerMin: edge.packetsPerMin,
          active: edge.active,
          stress: edge.stress,
        });
      }
    };

    const applyVisibilityAndHighlight = () => {
      const snap = snapshotRef.current;
      const activeLayer = layerFilterRef.current;
      const onlyIssues = onlyIssuesModeRef.current;
      const nodeMap = new Map((snap?.nodes || []).map((n) => [n.id, n]));
      const focusNodeId = hoveredNodeIdRef.current || selectedNodeIdRef.current;
      const useIsolation = Boolean(focusNodeId && isolateConnectionsRef.current);

      // Compute connected neighborhood when spotlighting a node
      const connectedNodeIds = new Set<string>();
      const connectedEdgeIds = new Set<string>();
      if (useIsolation && focusNodeId) {
        connectedNodeIds.add(focusNodeId);
        for (const rec of edgeRecords) {
          if (rec.from === focusNodeId || rec.to === focusNodeId) {
            connectedNodeIds.add(rec.from);
            connectedNodeIds.add(rec.to);
            connectedEdgeIds.add(rec.edgeId);
          }
        }
      }

      // Visibility & dimming for nodes
      for (const [nodeId, handle] of nodeHandles.entries()) {
        const nodeData = nodeMap.get(nodeId);
        let visible = true;
        if (activeLayer !== 'all' && handle.layer !== activeLayer) {
          visible = false;
        }
        if (onlyIssues && nodeData) {
          visible = nodeData.isOverloaded || nodeData.isWeak || nodeData.status === 'disabled';
        }
        handle.group.visible = visible;

        if (visible) {
          const dim = useIsolation ? (connectedNodeIds.has(nodeId) ? 1.0 : 0.24) : 1.0;
          applyNodeDimOpacity(handle, dim);
        }
      }

      // Update zone border tint & visibility (highlights weak/overloaded boundaries!)
      for (const zone of zoneHandles.values()) {
        const layerVisible =
          activeLayer === 'all' || zone.layer === activeLayer;
        zone.group.visible = layerVisible;

        const layerNodes = (snap?.nodes || []).filter((n) => n.layer === zone.layer);
        const hasOverload = layerNodes.some((n) => n.isOverloaded);
        const hasWeak = layerNodes.some((n) => n.isWeak);
        if (hasOverload) {
          zone.borderMaterial.color.setHex(0xef4444);
          zone.fillMaterial.color.setHex(0xef4444);
          zone.fillMaterial.opacity = 0.13;
          zone.borderMaterial.opacity = 0.92;
        } else if (hasWeak) {
          zone.borderMaterial.color.setHex(0xf59e0b);
          zone.fillMaterial.color.setHex(0xf59e0b);
          zone.fillMaterial.opacity = 0.1;
          zone.borderMaterial.opacity = 0.85;
        } else {
          zone.borderMaterial.color.setHex(zone.baseColorHex);
          zone.fillMaterial.color.setHex(zone.baseColorHex);
          zone.fillMaterial.opacity = 0.085;
          zone.borderMaterial.opacity = 0.62;
        }
      }

      // High-contrast connection highlighting
      for (const rec of edgeRecords) {
        const fromVisible = nodeHandles.get(rec.from)?.group.visible ?? true;
        const toVisible = nodeHandles.get(rec.to)?.group.visible ?? true;
        rec.mesh.visible = fromVisible && toVisible;
        if (!rec.mesh.visible) continue;

        const palette = EDGE_STRESS_COLORS[rec.stress] || EDGE_STRESS_COLORS.normal;
        if (useIsolation) {
          if (connectedEdgeIds.has(rec.edgeId)) {
            const isInbound = rec.to === focusNodeId;
            rec.material.color.setHex(
              rec.stress === 'overloaded' || rec.stress === 'error'
                ? palette.color
                : isInbound
                ? 0x38bdf8
                : 0x34d399
            );
            rec.material.emissive.setHex(
              rec.stress === 'overloaded' || rec.stress === 'error'
                ? palette.emissive
                : isInbound
                ? 0x0284c7
                : 0x059669
            );
            rec.material.emissiveIntensity = 1.55;
            rec.material.opacity = 0.98;
          } else {
            rec.material.color.setHex(palette.color);
            rec.material.emissive.setHex(palette.emissive);
            rec.material.emissiveIntensity = 0.08;
            rec.material.opacity = 0.07;
          }
        } else {
          rec.material.color.setHex(palette.color);
          rec.material.emissive.setHex(palette.emissive);
          rec.material.emissiveIntensity = rec.active ? 1.05 : 0.3;
          rec.material.opacity = rec.active ? palette.baseOpacity : 0.24;
        }
      }
    };

    let lastTopologyKey = '';

    const syncSnapshot = (snap: ArchitectureTelemetrySnapshot) => {
      const layout = computeArchitectureLayout(snap.nodes);
      const topologyKey = `${snap.nodes.map((n) => `${n.id}:${n.layer}`).join(',')}::${snap.edges
        .map((e) => e.id)
        .join(',')}`;

      if (topologyKey !== lastTopologyKey) {
        lastTopologyKey = topologyKey;

        // Rebuild working boundary zones
        clearZones();
        for (const zDef of layout.zoneBounds) {
          const zHandle = createBoundaryZoneMesh(zDef, maxAnisotropy);
          zonesGroup.add(zHandle.group);
          zoneHandles.set(zDef.id, zHandle);
        }

        // Remove stale nodes
        const currentIds = new Set(snap.nodes.map((n) => n.id));
        for (const [id, handle] of nodeHandles.entries()) {
          if (!currentIds.has(id)) {
            nodesGroup.remove(handle.group);
            disposeArchitectureNodeVisual(handle);
            nodeHandles.delete(id);
          }
        }

        // Add or reposition nodes cleanly
        for (const node of snap.nodes) {
          const pos = layout.positions.get(node.id) || new THREE.Vector3(0, 0, 0);
          const existing = nodeHandles.get(node.id);
          if (!existing) {
            const handle = createArchitectureNodeMesh(node, pos, maxAnisotropy);
            nodesGroup.add(handle.group);
            nodeHandles.set(node.id, handle);
          } else {
            existing.position.copy(pos);
            existing.group.position.copy(pos);
          }
        }

        raycastTargets.length = 0;
        for (const handle of nodeHandles.values()) {
          raycastTargets.push(handle.group);
        }

        rebuildEdges(snap, layout.positions);
      } else {
        const edgeMap = new Map(snap.edges.map((e) => [e.id, e]));
        for (const rec of edgeRecords) {
          const latest = edgeMap.get(rec.edgeId);
          if (!latest) continue;
          rec.packetsPerMin = latest.packetsPerMin;
          rec.active = latest.active;
          rec.stress = latest.stress;
        }
      }

      // Pulse nodes that just received brand-new live user workflow events
      if (snap.recentEvents) {
        const isFirstFill = seenEventIdsRef.current.size === 0;
        for (const evt of snap.recentEvents.slice(0, 10)) {
          if (!seenEventIdsRef.current.has(evt.id)) {
            seenEventIdsRef.current.add(evt.id);
            if (!isFirstFill) {
              const handle = nodeHandles.get(evt.nodeId);
              if (handle) {
                handle.pulseBoost = 1.0;
              }
            }
          }
        }
        if (seenEventIdsRef.current.size > 250) {
          seenEventIdsRef.current.clear();
          snap.recentEvents.forEach((e) => seenEventIdsRef.current.add(e.id));
        }
      }

      const selId = selectedNodeIdRef.current;
      for (const node of snap.nodes) {
        const handle = nodeHandles.get(node.id);
        if (handle) {
          updateArchitectureNodeVisual(handle, node, node.id === selId);
        }
      }

      applyVisibilityAndHighlight();
    };

    const focusOnNode = (nodeId: string) => {
      const handle = nodeHandles.get(nodeId);
      if (!handle) return;
      const p = handle.position;
      desiredTarget.set(p.x, p.y + 1.1, p.z);
      desiredCamPos.set(p.x + 3.2, Math.max(8.5, p.y + 8.8), p.z + 11.2);
      isTweeningCamera = true;
    };

    const applyCameraPreset = (preset: CameraPreset) => {
      const snap = snapshotRef.current;
      if (preset === 'overview') {
        desiredTarget.set(0, 0.6, -1.0);
        desiredCamPos.set(0, 26, 35);
        isTweeningCamera = true;
        return;
      }
      if (preset === 'core') {
        desiredTarget.set(0, 1.0, 5.4);
        desiredCamPos.set(6, 12.5, 20.5);
        isTweeningCamera = true;
        return;
      }
      if (preset === 'top') {
        desiredTarget.set(0, 0, -0.5);
        desiredCamPos.set(0, 44, 4.2);
        isTweeningCamera = true;
        return;
      }
      if (preset === 'overloads' && snap) {
        const firstOver = snap.overloadedNodes[0];
        if (firstOver) {
          focusOnNode(firstOver.id);
          return;
        }
      }
      if (preset === 'weak' && snap) {
        const firstWeak = snap.weakFunctions[0];
        if (firstWeak) {
          focusOnNode(firstWeak.id);
          return;
        }
      }
      desiredTarget.set(0, 0.6, -1.0);
      desiredCamPos.set(0, 26, 35);
      isTweeningCamera = true;
    };

    sceneSyncRef.current = {
      syncSnapshot,
      applyVisibilityAndHighlight,
      focusOnNode,
      applyCameraPreset,
    };

    if (snapshotRef.current) {
      syncSnapshot(snapshotRef.current);
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const findNodeId = (obj: THREE.Object3D | null): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.nodeId === 'string') return cur.userData.nodeId;
        cur = cur.parent;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(raycastTargets, true);
      let pickedId: string | null = null;
      for (const hit of hits) {
        const nodeId = findNodeId(hit.object);
        if (nodeId && nodeHandles.get(nodeId)?.group.visible) {
          pickedId = nodeId;
          break;
        }
      }

      onSelectNodeRef.current(pickedId);
      if (pickedId) {
        focusOnNode(pickedId);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(raycastTargets, true);
      let hoveredId: string | null = null;
      for (const hit of hits) {
        const nodeId = findNodeId(hit.object);
        if (nodeId && nodeHandles.get(nodeId)?.group.visible) {
          hoveredId = nodeId;
          break;
        }
      }

      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';

      if (hoveredId !== hoveredNodeIdRef.current) {
        hoveredNodeIdRef.current = hoveredId;
        applyVisibilityAndHighlight();
      }

      if (!hoveredId) {
        setHoveredInfo(null);
        return;
      }

      const nodeObj = snapshotRef.current?.nodes.find((n) => n.id === hoveredId) || null;
      if (nodeObj) {
        setHoveredInfo({
          node: nodeObj,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };

    const handlePointerLeave = () => {
      if (hoveredNodeIdRef.current !== null) {
        hoveredNodeIdRef.current = null;
        applyVisibilityAndHighlight();
      }
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 320);
      const h = Math.max(entry.contentRect.height, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Pre-warm shaders once on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const glCtx = renderer.getContext() as WebGL2RenderingContext;
      const sync = glCtx.fenceSync ? glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      glCtx.flush();
      const poll = () => {
        if (disposed) {
          glCtx.deleteSync(sync);
          return;
        }
        const state = glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS);
        if (state === glCtx.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          glCtx.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const animate = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (isTweeningCamera) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 6.0, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 6.0, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 6.0, delta);

        if (
          camera.position.distanceTo(desiredCamPos) < 0.08 &&
          controls.target.distanceTo(desiredTarget) < 0.05
        ) {
          isTweeningCamera = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoOrbitRef.current && !isTweeningCamera;
      controls.autoRotateSpeed = 0.45;
      controls.update();

      // Animate crystals, alert rings, weak beacons, and live event pulses
      let idxOffset = 0;
      for (const handle of nodeHandles.values()) {
        idxOffset += 0.41;
        if (!handle.group.visible) continue;

        if (handle.pulseBoost > 0.01) {
          handle.pulseBoost = Math.max(0, handle.pulseBoost - delta * 1.4);
        }

        const spinSpeed =
          handle.lastStatus === 'overloaded'
            ? 2.8
            : handle.lastStatus === 'busy'
            ? 1.5
            : handle.lastStatus === 'disabled'
            ? 0.15
            : 0.7;

        handle.crystal.rotation.y += delta * spinSpeed;
        handle.crystal.position.y = handle.baseY + Math.sin(elapsed * 2.1 + idxOffset) * 0.06;
        handle.orbitalRing.rotation.z += delta * spinSpeed * 0.85;

        const baseScale = 1.0 + handle.pulseBoost * 0.28 + (handle.lastIsSelected ? Math.sin(elapsed * 4.4) * 0.05 : 0);
        handle.baseGlowRing.scale.set(baseScale, baseScale, 1);

        if (handle.alertRing.visible) {
          const alertPulse = handle.lastIsOverloaded
            ? 1.0 + Math.sin(elapsed * 5.6 + idxOffset) * 0.14
            : 1.0 + Math.sin(elapsed * 3.0 + idxOffset) * 0.08;
          handle.alertRing.scale.set(alertPulse, alertPulse, 1);
        }

        if (handle.weakBeacon.visible) {
          handle.weakBeacon.rotation.y += delta * 2.6;
          handle.weakBeacon.position.y = handle.baseY + 0.72 + Math.sin(elapsed * 3.8 + idxOffset) * 0.09;
        }
      }

      // Animate real-time packets along visible active edges (emphasize spotlighted edges!)
      const focusNodeId = hoveredNodeIdRef.current || selectedNodeIdRef.current;
      const isolate = Boolean(focusNodeId && isolateConnectionsRef.current);

      let usedSlots = 0;
      for (let i = 0; i < edgeRecords.length && usedSlots < MAX_PACKETS; i++) {
        const rec = edgeRecords[i];
        if (!rec.mesh.visible) continue;
        const isFocusedEdge = !isolate || rec.from === focusNodeId || rec.to === focusNodeId;
        if (!isFocusedEdge) continue;
        if (!rec.active && rec.packetsPerMin <= 0 && !isolate) continue;

        const perEdgeCount = isolate
          ? Math.min(8, Math.max(2, Math.round(2 + Math.sqrt(Math.max(1, rec.packetsPerMin)) * 0.55)))
          : Math.min(7, Math.max(1, Math.round(1 + Math.sqrt(rec.packetsPerMin) * 0.5)));
        const flowSpeed = Math.min(1.25, 0.24 + rec.packetsPerMin * 0.015);

        const isInbound = isolate && rec.to === focusNodeId;
        const colHex =
          rec.stress === 'overloaded' || rec.stress === 'error'
            ? EDGE_STRESS_COLORS[rec.stress].color
            : isolate
            ? isInbound
              ? 0x7dd3fc
              : 0x6ee7b7
            : EDGE_STRESS_COLORS[rec.stress].color;
        _tempColor.setHex(colHex);

        for (let k = 0; k < perEdgeCount && usedSlots < MAX_PACKETS; k++) {
          const slot = packetSlots[usedSlots];
          slot.progress = (slot.progress + delta * flowSpeed * (0.85 + 0.15 * (k % 2))) % 1;
          const t = (slot.progress + k / perEdgeCount) % 1;
          rec.curve.getPointAt(t, _tempPos);

          const s = rec.stress === 'overloaded' ? 1.32 : isolate ? 1.15 : 0.95;
          _dummyMatrix.makeTranslation(_tempPos.x, _tempPos.y, _tempPos.z);
          _tempScale.set(s, s, s);
          _dummyMatrix.scale(_tempScale);
          packetMesh.setMatrixAt(usedSlots, _dummyMatrix);
          packetMesh.setColorAt(usedSlots, _tempColor);
          usedSlots++;
        }
      }

      for (let i = usedSlots; i < MAX_PACKETS; i++) {
        packetMesh.setMatrixAt(i, _hiddenMatrix);
      }
      if (packetMesh.instanceColor) {
        packetMesh.instanceColor.needsUpdate = true;
      }
      packetMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    };

    if (isSoftwareGl) {
      frameId = requestAnimationFrame(animate);
    } else {
      frameId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCameraTween);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      clearZones();
      for (const handle of nodeHandles.values()) {
        disposeArchitectureNodeVisual(handle);
      }
      nodeHandles.clear();

      for (const rec of edgeRecords) {
        rec.mesh.geometry.dispose();
        rec.material.dispose();
      }
      edgeRecords.length = 0;

      packetGeo.dispose();
      packetMat.dispose();
      baseFloor.geometry.dispose();
      baseFloorMat.dispose();
      floorGrid.geometry.dispose();
      if (Array.isArray(floorGrid.material)) {
        floorGrid.material.forEach((m) => m.dispose());
      } else {
        floorGrid.material.dispose();
      }

      envRT.dispose();
      scene.environment = null;
      renderer.dispose();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      sceneSyncRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (snapshot && sceneSyncRef.current) {
      sceneSyncRef.current.syncSnapshot(snapshot);
    }
  }, [snapshot, selectedNodeId]);

  useEffect(() => {
    sceneSyncRef.current?.applyVisibilityAndHighlight();
  }, [layerFilter, onlyIssuesMode, isolateConnections, selectedNodeId]);

  useEffect(() => {
    if (selectedNodeId && focusRequestToken > 0) {
      sceneSyncRef.current?.focusOnNode(selectedNodeId);
    }
  }, [selectedNodeId, focusRequestToken]);

  useEffect(() => {
    sceneSyncRef.current?.applyCameraPreset(cameraPreset);
  }, [cameraPreset, presetTriggerToken]);

  const hoverMeta = hoveredInfo ? STATUS_VISUAL_META[hoveredInfo.node.status] : null;
  const hoverBoundary = hoveredInfo ? getNodeBoundaryDetails(hoveredInfo.node) : null;

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-[#09111f]">
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09111f] text-slate-200 p-6 text-center">
          <p className="text-sm font-bold text-amber-300">
            3D graphics unavailable in this browser
          </p>
          <p className="mt-2 max-w-md text-xs text-slate-400">
            Switch to the Simple Flow Map button above to view the full live architecture, boundaries, and user workflow cleanly.
          </p>
        </div>
      )}

      {hoveredInfo && hoverMeta && hoverBoundary && !contextLost && (
        <div
          className="pointer-events-none absolute z-10 w-68 rounded-lg border border-slate-600/80 bg-[#0b1324] px-3 py-2.5 text-xs text-slate-100 shadow-2xl"
          style={{
            left: Math.min(hoveredInfo.x + 16, (containerRef.current?.clientWidth || 400) - 284),
            top: Math.max(12, Math.min(hoveredInfo.y + 16, (containerRef.current?.clientHeight || 400) - 180)),
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-sky-300 truncate">
                {hoverBoundary.boundaryName} · {hoverBoundary.accessLabel}
              </div>
              <div className="font-bold text-white truncate">{hoveredInfo.node.label}</div>
            </div>
            <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${hoverMeta.badgeClass}`}>
              {hoverMeta.shortLabel}
            </span>
          </div>

          <div className="mt-2">
            <div className="flex items-center justify-between text-[10px] text-slate-300 tabular-nums mb-1">
              <span>Live Load</span>
              <span className="font-bold">{hoveredInfo.node.loadScore}%</span>
            </div>
            <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${hoverMeta.barClass}`}
                style={{ width: `${Math.max(4, Math.min(100, hoveredInfo.node.loadScore))}%` }}
              />
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
            <div>
              <span className="block text-[10px] text-slate-400">Traffic/m</span>
              <span className="font-semibold text-white">{getNodeTrafficPerMin(hoveredInfo.node)}</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Latency</span>
              <span className="font-semibold text-white">{hoveredInfo.node.avgLatencyMs}ms</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Errors</span>
              <span className={`font-semibold ${hoveredInfo.node.errorRatePct > 3 ? 'text-rose-300' : 'text-white'}`}>
                {hoveredInfo.node.errorRatePct}%
              </span>
            </div>
          </div>

          {(hoveredInfo.node.isOverloaded && hoveredInfo.node.overloadReason) && (
            <p className="mt-2 border-t border-slate-800 pt-1.5 text-[10px] text-rose-300 leading-snug">
              Overload: {hoveredInfo.node.overloadReason}
            </p>
          )}
          {(!hoveredInfo.node.isOverloaded && hoveredInfo.node.isWeak && hoveredInfo.node.weakReasons[0]) && (
            <p className="mt-2 border-t border-slate-800 pt-1.5 text-[10px] text-amber-300 leading-snug">
              Weak: {hoveredInfo.node.weakReasons[0]}
            </p>
          )}
          <p className="mt-1.5 text-[10px] text-slate-400">
            Click to inspect controls &amp; workflow
          </p>
        </div>
      )}
    </div>
  );
};
