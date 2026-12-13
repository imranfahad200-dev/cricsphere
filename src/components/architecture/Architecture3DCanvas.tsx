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
  computeArchitectureLayoutPositions,
  createArchitectureNodeMesh,
  disposeArchitectureNodeVisual,
  updateArchitectureNodeVisual,
  type Node3DVisualHandle,
} from './architectureModels';

export type CameraPreset = 'overview' | 'core' | 'top' | 'overloads' | 'weak';

interface Architecture3DCanvasProps {
  snapshot: ArchitectureTelemetrySnapshot | null;
  selectedNodeId: string | null;
  layerFilter: ArchitectureLayer | 'all';
  onlyIssuesMode: boolean;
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
  curve: THREE.CatmullRomCurve3;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  packetsPerMin: number;
  active: boolean;
  stress: ArchitectureWorkflowEdge['stress'];
}

interface PacketInstanceSlot {
  edgeIndex: number;
  progress: number;
  speed: number;
}

const EDGE_STRESS_COLORS: Record<ArchitectureWorkflowEdge['stress'], { color: number; emissive: number }> = {
  normal: { color: 0x0ea5e9, emissive: 0x0284c7 },
  heavy: { color: 0xf59e0b, emissive: 0xd97706 },
  overloaded: { color: 0xef4444, emissive: 0xdc2626 },
  error: { color: 0xf43f5e, emissive: 0xbe123c },
};

const MAX_PACKETS = 180;

export const Architecture3DCanvas: React.FC<Architecture3DCanvasProps> = ({
  snapshot,
  selectedNodeId,
  layerFilter,
  onlyIssuesMode,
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

  // Latest React props kept in refs for zero-stale access inside requestAnimationFrame
  const snapshotRef = useRef<ArchitectureTelemetrySnapshot | null>(snapshot);
  const selectedNodeIdRef = useRef<string | null>(selectedNodeId);
  const layerFilterRef = useRef<ArchitectureLayer | 'all'>(layerFilter);
  const onlyIssuesModeRef = useRef<boolean>(onlyIssuesMode);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const onSelectNodeRef = useRef(onSelectNode);

  snapshotRef.current = snapshot;
  selectedNodeIdRef.current = selectedNodeId;
  layerFilterRef.current = layerFilter;
  onlyIssuesModeRef.current = onlyIssuesMode;
  autoOrbitRef.current = autoOrbit;
  onSelectNodeRef.current = onSelectNode;

  // Imperative refs to Three.js scene objects for reactive updates without scene rebuild
  const sceneSyncRef = useRef<{
    syncSnapshot: (snap: ArchitectureTelemetrySnapshot) => void;
    applyVisibilityFilter: () => void;
    focusOnNode: (nodeId: string) => void;
    applyCameraPreset: (preset: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // 1. Renderer setup & software-WebGL guard
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const glRendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /swiftshader|llvmpipe|software|microsoft basic/i.test(glRendererStr);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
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

    // 2. Scene, Studio Lighting & Environment IBL
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050a14);
    scene.fog = new THREE.FogExp2(0x050a14, 0.0115);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(18, 28, 16);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 75;
      keyLight.shadow.camera.left = -26;
      keyLight.shadow.camera.right = 26;
      keyLight.shadow.camera.top = 26;
      keyLight.shadow.camera.bottom = -26;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    fillLight.position.set(-20, 14, -18);
    scene.add(fillLight);

    // 3. Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 160);
    camera.position.set(0, 22, 31);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 8.5;
    controls.maxDistance = 58;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.minPolarAngle = 0.14;
    controls.target.set(0, 1.0, 0);

    // Camera transition state (smooth THREE.MathUtils.damp; cancelled immediately if user drags)
    const desiredCamPos = new THREE.Vector3().copy(camera.position);
    const desiredTarget = new THREE.Vector3().copy(controls.target);
    let isTweeningCamera = false;

    const cancelCameraTween = () => {
      isTweeningCamera = false;
    };
    controls.addEventListener('start', cancelCameraTween);

    // 4. Stadium Command Floor Deck (etched concentric architectural rings)
    const deckGroup = new THREE.Group();
    const baseFloorMat = new THREE.MeshStandardMaterial({
      color: 0x070d1a,
      roughness: 0.78,
      metalness: 0.25,
    });
    const baseFloor = new THREE.Mesh(new THREE.CylinderGeometry(28, 29, 0.4, 64), baseFloorMat);
    baseFloor.position.y = -0.22;
    baseFloor.receiveShadow = true;
    deckGroup.add(baseFloor);

    const ringRadii = [5.8, 12.6, 17.5, 22.8];
    const deckRingMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    ringRadii.forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.05, r + 0.05, 72), deckRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      deckGroup.add(ring);
    });

    const polarGrid = new THREE.GridHelper(52, 26, 0x1e3a5f, 0x0f1c30);
    polarGrid.position.y = 0.004;
    deckGroup.add(polarGrid);
    scene.add(deckGroup);

    // 5. Dynamic Node, Edge & Packet Containers
    const nodesGroup = new THREE.Group();
    const edgesGroup = new THREE.Group();
    scene.add(edgesGroup);
    scene.add(nodesGroup);

    const nodeHandles = new Map<string, Node3DVisualHandle>();
    const edgeRecords: EdgeVisualRecord[] = [];
    const raycastTargets: THREE.Object3D[] = [];

    // Pre-allocated InstancedMesh for real-time data packets streaming along splines
    const packetGeo = new THREE.SphereGeometry(0.17, 10, 10);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.2,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, MAX_PACKETS);
    packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    packetMesh.frustumCulled = false;
    scene.add(packetMesh);

    const packetSlots: PacketInstanceSlot[] = [];
    for (let i = 0; i < MAX_PACKETS; i++) {
      packetSlots.push({
        edgeIndex: 0,
        progress: (i / MAX_PACKETS) % 1,
        speed: 0.22 + (i % 5) * 0.05,
      });
    }

    const dummyMatrix = new THREE.Matrix4();
    const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    const tempVec = new THREE.Vector3();
    const tempColor = new THREE.Color();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const rebuildEdges = (
      snap: ArchitectureTelemetrySnapshot,
      layoutPositions: Map<string, THREE.Vector3>
    ) => {
      // Clear previous edge tubes cleanly
      for (const rec of edgeRecords) {
        edgesGroup.remove(rec.mesh);
        rec.mesh.geometry.dispose();
        rec.material.dispose();
      }
      edgeRecords.length = 0;

      const tubularSegments = isSoftwareGl ? 14 : 26;
      const radialSegments = isSoftwareGl ? 5 : 7;

      for (const edge of snap.edges) {
        const fromPos = layoutPositions.get(edge.from);
        const toPos = layoutPositions.get(edge.to);
        if (!fromPos || !toPos) continue;

        const mid = new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5);
        const dist = fromPos.distanceTo(toPos);
        mid.y += Math.min(3.4, Math.max(0.85, dist * 0.16));

        const startPt = fromPos.clone().setY(fromPos.y + 0.35);
        const endPt = toPos.clone().setY(toPos.y + 0.35);
        const curve = new THREE.CatmullRomCurve3([startPt, mid, endPt]);

        const tubeRadius = edge.stress === 'overloaded' ? 0.08 : edge.active ? 0.055 : 0.036;
        const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, false);
        const palette = EDGE_STRESS_COLORS[edge.stress] || EDGE_STRESS_COLORS.normal;
        const tubeMat = new THREE.MeshStandardMaterial({
          color: palette.color,
          emissive: palette.emissive,
          emissiveIntensity: edge.active ? 0.9 : 0.25,
          transparent: true,
          opacity: edge.active ? 0.72 : 0.24,
          roughness: 0.3,
          metalness: 0.4,
        });

        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        edgesGroup.add(tubeMesh);

        edgeRecords.push({
          edgeId: edge.id,
          from: edge.from,
          to: edge.to,
          curve,
          mesh: tubeMesh,
          material: tubeMat,
          packetsPerMin: edge.packetsPerMin,
          active: edge.active,
          stress: edge.stress,
        });
      }
    };

    let lastTopologyKey = '';

    const applyVisibilityFilter = () => {
      const snap = snapshotRef.current;
      const activeLayer = layerFilterRef.current;
      const onlyIssues = onlyIssuesModeRef.current;
      const nodeMap = new Map((snap?.nodes || []).map((n) => [n.id, n]));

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
      }

      for (const rec of edgeRecords) {
        const fromVisible = nodeHandles.get(rec.from)?.group.visible ?? true;
        const toVisible = nodeHandles.get(rec.to)?.group.visible ?? true;
        rec.mesh.visible = fromVisible && toVisible;
      }
    };

    const syncSnapshot = (snap: ArchitectureTelemetrySnapshot) => {
      const layoutPositions = computeArchitectureLayoutPositions(snap.nodes);
      const topologyKey = `${snap.nodes.map((n) => n.id).join(',')}::${snap.edges.map((e) => e.id).join(',')}`;

      if (topologyKey !== lastTopologyKey) {
        lastTopologyKey = topologyKey;
        // Dispose stale nodes if topology changed
        const currentIds = new Set(snap.nodes.map((n) => n.id));
        for (const [id, handle] of nodeHandles.entries()) {
          if (!currentIds.has(id)) {
            nodesGroup.remove(handle.group);
            disposeArchitectureNodeVisual(handle);
            nodeHandles.delete(id);
          }
        }

        // Create missing node meshes
        for (const node of snap.nodes) {
          if (!nodeHandles.has(node.id)) {
            const pos = layoutPositions.get(node.id) || new THREE.Vector3(0, 0, 0);
            const handle = createArchitectureNodeMesh(node, pos, maxAnisotropy);
            nodesGroup.add(handle.group);
            nodeHandles.set(node.id, handle);
          }
        }

        // Refresh raycast list
        raycastTargets.length = 0;
        for (const handle of nodeHandles.values()) {
          raycastTargets.push(handle.group);
        }

        rebuildEdges(snap, layoutPositions);
      } else {
        // Update edge styles & throughput without rebuilding TubeGeometry
        const edgeMap = new Map(snap.edges.map((e) => [e.id, e]));
        for (const rec of edgeRecords) {
          const latest = edgeMap.get(rec.edgeId);
          if (!latest) continue;
          rec.packetsPerMin = latest.packetsPerMin;
          rec.active = latest.active;
          rec.stress = latest.stress;
          const palette = EDGE_STRESS_COLORS[latest.stress] || EDGE_STRESS_COLORS.normal;
          rec.material.color.setHex(palette.color);
          rec.material.emissive.setHex(palette.emissive);
          rec.material.emissiveIntensity = latest.active ? 0.95 : 0.22;
          rec.material.opacity = latest.active ? 0.78 : 0.22;
        }
      }

      // Update node visuals in place
      const selId = selectedNodeIdRef.current;
      for (const node of snap.nodes) {
        const handle = nodeHandles.get(node.id);
        if (handle) {
          updateArchitectureNodeVisual(handle, node, node.id === selId);
        }
      }

      applyVisibilityFilter();
    };

    const focusOnNode = (nodeId: string) => {
      const handle = nodeHandles.get(nodeId);
      if (!handle) return;
      const p = handle.position;
      // Offset camera gently outward from scene center toward viewer side
      const radialDir = new THREE.Vector3(p.x, 0, p.z);
      if (radialDir.lengthSq() < 0.1) {
        radialDir.set(0, 0, 1);
      } else {
        radialDir.normalize();
      }
      desiredTarget.set(p.x, p.y + 1.15, p.z);
      desiredCamPos.set(
        p.x + radialDir.x * 8.2 + 2.6,
        Math.max(7.2, p.y + 7.5),
        p.z + radialDir.z * 8.2 + 3.2
      );
      isTweeningCamera = true;
    };

    const applyCameraPreset = (preset: CameraPreset) => {
      const snap = snapshotRef.current;
      if (preset === 'overview') {
        desiredTarget.set(0, 1.0, 0);
        desiredCamPos.set(0, 22, 31);
        isTweeningCamera = true;
        return;
      }
      if (preset === 'core') {
        desiredTarget.set(0, 1.3, -0.4);
        desiredCamPos.set(7.5, 9.5, 11.5);
        isTweeningCamera = true;
        return;
      }
      if (preset === 'top') {
        desiredTarget.set(0, 0, 0);
        desiredCamPos.set(0, 39, 5.5);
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
      desiredTarget.set(0, 1.0, 0);
      desiredCamPos.set(0, 22, 31);
      isTweeningCamera = true;
    };

    sceneSyncRef.current = {
      syncSnapshot,
      applyVisibilityFilter,
      focusOnNode,
      applyCameraPreset,
    };

    if (snapshotRef.current) {
      syncSnapshot(snapshotRef.current);
    }

    // 6. Raycasting for Hover Tooltip & Click Selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverNodeId: string | null = null;

    const findNodeIdFromIntersection = (obj: THREE.Object3D | null): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.nodeId === 'string') {
          return cur.userData.nodeId;
        }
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
      // Ignore camera orbit drags
      if (dx * dx + dy * dy > 36) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(raycastTargets, true);
      let pickedId: string | null = null;
      for (const hit of hits) {
        const nodeId = findNodeIdFromIntersection(hit.object);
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
        const nodeId = findNodeIdFromIntersection(hit.object);
        if (nodeId && nodeHandles.get(nodeId)?.group.visible) {
          hoveredId = nodeId;
          break;
        }
      }

      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';

      if (!hoveredId) {
        if (lastHoverNodeId !== null) {
          lastHoverNodeId = null;
          setHoveredInfo(null);
        }
        return;
      }

      const nodeObj = snapshotRef.current?.nodes.find((n) => n.id === hoveredId) || null;
      if (nodeObj) {
        lastHoverNodeId = hoveredId;
        setHoveredInfo({
          node: nodeObj,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };

    const handlePointerLeave = () => {
      lastHoverNodeId = null;
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // 7. ResizeObserver for responsive container fitting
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

    // 8. Frame Loop (zero per-frame allocations)
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth damped camera tween toward focused target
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

      controls.autoRotate = autoOrbitRef.current && !isTweeningCamera;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      // Animate crystals, rings, and weak beacons
      let idxOffset = 0;
      for (const handle of nodeHandles.values()) {
        idxOffset += 0.37;
        if (!handle.group.visible) continue;

        const spinSpeed =
          handle.lastStatus === 'overloaded'
            ? 2.8
            : handle.lastStatus === 'busy'
            ? 1.5
            : handle.lastStatus === 'disabled'
            ? 0.2
            : 0.75;

        handle.crystal.rotation.y += delta * spinSpeed;
        handle.crystal.position.y = handle.baseY + Math.sin(elapsed * 2.1 + idxOffset) * 0.07;

        handle.orbitalRing.rotation.z += delta * spinSpeed * 0.85;
        if (handle.lastStatus === 'overloaded' || handle.lastIsSelected) {
          const pulse = 1.0 + Math.sin(elapsed * 5.2 + idxOffset) * 0.09;
          handle.baseGlowRing.scale.set(pulse, pulse, 1);
        } else {
          handle.baseGlowRing.scale.set(1, 1, 1);
        }

        if (handle.weakBeacon.visible) {
          handle.weakBeacon.rotation.y += delta * 2.4;
          handle.weakBeacon.position.y = handle.baseY + 0.78 + Math.sin(elapsed * 3.8 + idxOffset) * 0.09;
        }
      }

      // Animate instanced data packets strictly proportional to real active traffic
      const activeEdgeIndices: number[] = [];
      for (let i = 0; i < edgeRecords.length; i++) {
        if (edgeRecords[i].mesh.visible && (edgeRecords[i].active || edgeRecords[i].packetsPerMin > 0)) {
          activeEdgeIndices.push(i);
        }
      }

      if (activeEdgeIndices.length === 0) {
        for (let i = 0; i < MAX_PACKETS; i++) {
          packetMesh.setMatrixAt(i, hiddenMatrix);
        }
      } else {
        // Assign packet budget dynamically across active workflow edges based on packetsPerMin
        let usedSlots = 0;
        for (let a = 0; a < activeEdgeIndices.length && usedSlots < MAX_PACKETS; a++) {
          const eIdx = activeEdgeIndices[a];
          const rec = edgeRecords[eIdx];
          const perEdgeCount = Math.min(8, Math.max(1, Math.round(1 + Math.sqrt(rec.packetsPerMin) * 0.6)));
          const flowSpeed = Math.min(1.4, 0.22 + rec.packetsPerMin * 0.015);
          const colHex = EDGE_STRESS_COLORS[rec.stress]?.color ?? 0x38bdf8;
          tempColor.setHex(colHex);

          for (let k = 0; k < perEdgeCount && usedSlots < MAX_PACKETS; k++) {
            const slot = packetSlots[usedSlots];
            slot.edgeIndex = eIdx;
            slot.progress = (slot.progress + delta * flowSpeed) % 1;
            const t = (slot.progress + k / perEdgeCount) % 1;
            rec.curve.getPointAt(t, tempVec);

            const s = rec.stress === 'overloaded' ? 1.25 : 0.92;
            dummyMatrix.makeTranslation(tempVec.x, tempVec.y, tempVec.z);
            dummyMatrix.scale(tempVec.set(s, s, s));
            packetMesh.setMatrixAt(usedSlots, dummyMatrix);
            packetMesh.setColorAt(usedSlots, tempColor);
            usedSlots++;
          }
        }
        for (let i = usedSlots; i < MAX_PACKETS; i++) {
          packetMesh.setMatrixAt(i, hiddenMatrix);
        }
        if (packetMesh.instanceColor) {
          packetMesh.instanceColor.needsUpdate = true;
        }
      }
      packetMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCameraTween);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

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
      deckRingMat.dispose();
      polarGrid.geometry.dispose();
      if (Array.isArray(polarGrid.material)) {
        polarGrid.material.forEach((m) => m.dispose());
      } else {
        polarGrid.material.dispose();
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

  // Push live telemetry updates directly into Three.js meshes
  useEffect(() => {
    if (snapshot && sceneSyncRef.current) {
      sceneSyncRef.current.syncSnapshot(snapshot);
    }
  }, [snapshot, selectedNodeId]);

  // Apply layer / issues filter visibility immediately
  useEffect(() => {
    sceneSyncRef.current?.applyVisibilityFilter();
  }, [layerFilter, onlyIssuesMode]);

  // Trigger camera focus when selectedNodeId changes from inspector / drawer clicks
  useEffect(() => {
    if (selectedNodeId && focusRequestToken > 0) {
      sceneSyncRef.current?.focusOnNode(selectedNodeId);
    }
  }, [selectedNodeId, focusRequestToken]);

  // Trigger camera preset glides when preset button pressed
  useEffect(() => {
    sceneSyncRef.current?.applyCameraPreset(cameraPreset);
  }, [cameraPreset, presetTriggerToken]);

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-[#050a14]">
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050a14] text-slate-200 p-6 text-center">
          <p className="text-sm font-black uppercase tracking-widest text-amber-400">
            WebGL 3D Context Unavailable
          </p>
          <p className="mt-2 max-w-md text-xs text-slate-400">
            Hardware 3D acceleration was interrupted or blocked in this browser. Live telemetry diagnostics remain active in the inspector drawer.
          </p>
        </div>
      )}

      {hoveredInfo && !contextLost && (
        <div
          className="pointer-events-none absolute z-10 w-60 rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2.5 text-xs text-slate-100 shadow-2xl"
          style={{
            left: Math.min(hoveredInfo.x + 14, (containerRef.current?.clientWidth || 400) - 252),
            top: Math.max(12, Math.min(hoveredInfo.y + 14, (containerRef.current?.clientHeight || 400) - 135)),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-white truncate">{hoveredInfo.node.label}</span>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                hoveredInfo.node.status === 'overloaded'
                  ? 'bg-rose-500/20 text-rose-300'
                  : hoveredInfo.node.status === 'weak'
                  ? 'bg-amber-500/20 text-amber-300'
                  : hoveredInfo.node.status === 'busy'
                  ? 'bg-sky-500/20 text-sky-300'
                  : hoveredInfo.node.status === 'disabled'
                  ? 'bg-slate-700 text-slate-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {hoveredInfo.node.status}
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[11px] text-slate-300 tabular-nums">
            <div>
              <span className="block text-[9px] uppercase text-slate-500">Traffic/m</span>
              <span className="font-semibold text-white">
                {hoveredInfo.node.hitsLastMinute + hoveredInfo.node.clientViewsLastMinute}
              </span>
            </div>
            <div>
              <span className="block text-[9px] uppercase text-slate-500">Load</span>
              <span className="font-semibold text-white">{hoveredInfo.node.loadScore}%</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase text-slate-500">Latency</span>
              <span className="font-semibold text-white">{hoveredInfo.node.avgLatencyMs}ms</span>
            </div>
          </div>
          {hoveredInfo.node.isWeak && hoveredInfo.node.weakReasons[0] && (
            <p className="mt-1.5 border-t border-slate-800 pt-1 text-[10px] text-amber-300 leading-snug">
              {hoveredInfo.node.weakReasons[0]}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
