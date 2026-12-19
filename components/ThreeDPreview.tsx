import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { Unit, ProfileSystem, WindowNode } from '../types';

export interface ThreeDPreviewHandle {
  captureSnapshot: (whiteBg?: boolean) => string | null;
  resetView: () => void;
  setAngle: (yaw: number, pitch?: number) => void;
  rotateY: (delta: number) => void;
}

interface ThreeDPreviewProps {
  unit: Unit;
  system: ProfileSystem;
  scale?: number;
  backgroundColor?: string;
  onAngleChange?: (yaw: number) => void;
  onSnapshotReady?: (dataUrl: string) => void;
}

const getProfileHexColor = (colorKey?: string, specificColor?: string, isPvc = false): number => {
  const combined = `${specificColor || ''} ${colorKey || ''}`.toLowerCase();
  if (isPvc) {
    if (combined.includes('wood') || combined.includes('ahsap') || combined.includes('ahşap')) return 0xa67449;
    if (combined.includes('bronze') || combined.includes('bronz')) return 0xa38f7a;
    if (combined.includes('9005') || combined.includes('siyah') || combined.includes('black')) return 0x4a4640;
    if (combined.includes('7016') || combined.includes('antrasit') || combined.includes('anthracite')) return 0xcfc4b4;
    if (combined.includes('9006') || combined.includes('silver') || combined.includes('gümüş')) return 0xdcd5c9;
    // Default / white / raw PVC -> warm architectural cream-beige so PVC is clearly distinct from aluminum
    return 0xe8dfd0;
  }
  if (combined.includes('9016') || combined.includes('beyaz') || combined.includes('white')) return 0xf8fafc;
  if (combined.includes('7016') || combined.includes('antrasit') || combined.includes('anthracite')) return 0x334155;
  if (combined.includes('9005') || combined.includes('siyah') || combined.includes('black')) return 0x18181b;
  if (combined.includes('bronze') || combined.includes('bronz')) return 0x78553d;
  if (combined.includes('wood') || combined.includes('ahsap') || combined.includes('ahşap')) return 0x854d0e;
  if (combined.includes('pres') || combined.includes('ham') || combined.includes('raw')) return 0x94a3b8;
  if (combined.includes('9006') || combined.includes('silver') || combined.includes('gümüş')) return 0xcfd6dc;
  if (combined.includes('eloxal') || combined.includes('eloksal')) return 0x64748b;
  return 0x475569;
};

const ThreeDPreview = forwardRef<ThreeDPreviewHandle, ThreeDPreviewProps>(({
  unit,
  system,
  scale = 0.20,
  backgroundColor = '#f8fafc',
  onAngleChange,
  onSnapshotReady
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animationFrameRef = useRef<number>(0);
  const groupRef = useRef<THREE.Group | null>(null);

  useImperativeHandle(ref, () => ({
    captureSnapshot: (whiteBg = true): string | null => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const prevBg = scene.background;
      
      if (whiteBg) {
        scene.background = new THREE.Color(0xffffff);
      }
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png', 1.0);
      
      scene.background = prevBg;
      renderer.render(scene, camera);
      return dataUrl;
    },
    resetView: () => {
      if (groupRef.current && cameraRef.current) {
        groupRef.current.rotation.set(0, 0, 0);
        const maxDim = Math.max(unit.width, unit.height);
        cameraRef.current.position.set(maxDim * 0.55, maxDim * 0.35, maxDim * 2.8);
        cameraRef.current.lookAt(0, 0, 0);
        onAngleChange?.(0);
      }
    },
    setAngle: (yaw: number, pitch = 0) => {
      if (groupRef.current) {
        groupRef.current.rotation.y = yaw;
        groupRef.current.rotation.x = pitch;
        onAngleChange?.(yaw);
      }
    },
    rotateY: (delta: number) => {
      if (groupRef.current) {
        groupRef.current.rotation.y += delta;
        onAngleChange?.(groupRef.current.rotation.y);
      }
    }
  }));

  useEffect(() => {
    if (groupRef.current) {
      const s = scale * 5; 
      const isExterior = unit.viewPerspective === 'exterior';
      groupRef.current.scale.set(isExterior ? -s : s, s, s);
    }
  }, [scale, unit.viewPerspective]);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColor); 
    sceneRef.current = scene;

    const width = containerRef.current.clientWidth || 600;
    const height = containerRef.current.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 100000);
    
    const maxDim = Math.max(unit.width, unit.height);
    camera.position.set(maxDim * 0.55, maxDim * 0.35, maxDim * 2.8);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true, 
      preserveDrawingBuffer: true 
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.3);
    mainLight.position.set(maxDim * 1.2, maxDim * 1.5, maxDim * 1.8);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 1024;
    mainLight.shadow.mapSize.height = 1024;
    mainLight.shadow.camera.left = -maxDim * 1.2;
    mainLight.shadow.camera.right = maxDim * 1.2;
    mainLight.shadow.camera.top = maxDim * 1.2;
    mainLight.shadow.camera.bottom = -maxDim * 1.2;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.6);
    fillLight.position.set(-maxDim, -maxDim * 0.5, maxDim);
    scene.add(fillLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.4);
    backLight.position.set(0, maxDim, -maxDim);
    scene.add(backLight);

    const isPvc = system.materialType === 'pvc';
    const isSlidingSystem = system.type === 'sliding';
    const aluHex = getProfileHexColor(unit.color, unit.specificColor, isPvc);

    const profileMaterial = new THREE.MeshStandardMaterial({
      color: aluHex,
      metalness: isPvc ? 0.02 : 0.82,
      roughness: isPvc ? 0.42 : 0.23,
    });

    const thermalBreakMaterial = new THREE.MeshStandardMaterial({
      color: 0x0f172a, // Dark matte polyamide PA66 GF25 thermal break bar
      metalness: 0.05,
      roughness: 0.82,
    });

    const gasketMaterial = new THREE.MeshStandardMaterial({
      color: isPvc ? 0x94a3b8 : 0x111827, // Grey TPE gasket for PVC, black EPDM for aluminum
      metalness: 0.02,
      roughness: isPvc ? 0.75 : 0.88,
    });

    const railMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, // Satin stainless/anodized sliding track rail
      metalness: 0.92,
      roughness: 0.16,
    });

    const thresholdMaterial = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Architectural satin amber/gold
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x451a03,
    });

    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
      metalness: 0.25,
      roughness: 0.05,
      side: THREE.DoubleSide,
    });

    // Technical Dashed Lines for Opening direction
    const symbolMaterial = new THREE.LineDashedMaterial({
      color: 0x0f172a,
      dashSize: 30,
      gapSize: 20,
      linewidth: 2,
    });

    const hardwareMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.95,
      roughness: 0.12,
    });

    // Real system & selected profile code derived dimensions
    const frameCodeStr = `${unit.selectedFrameProfile || system.profileCodes?.frame || ''}`.toLowerCase();
    const isNarrowFrame = frameCodeStr.includes('141') || frameCodeStr.includes('dar') || frameCodeStr.includes('narrow');
    const isFlushFrame = frameCodeStr.includes('103') || frameCodeStr.includes('hemyüz') || frameCodeStr.includes('hemyuz') || frameCodeStr.includes('flush');
    const hasFlange = !isSlidingSystem && (
      frameCodeStr.includes('112') ||
      frameCodeStr.includes('122') ||
      frameCodeStr.includes('132') ||
      frameCodeStr.includes('133') ||
      frameCodeStr.includes('142') ||
      frameCodeStr.includes('pervaz') ||
      frameCodeStr.includes('flan')
    );

    const frameW = Math.max(38, Math.round((system.frameWidth || 64) * (isNarrowFrame ? 0.85 : 1)));
    const frameDepth = Math.max(40, system.frameDepth || 65);
    const sashDepth = Math.max(32, system.sashDepth || (isSlidingSystem ? 45 : frameDepth + 10));
    const thermalBreakW = !isPvc && system.thermalBreakWidth && system.thermalBreakWidth > 0
      ? Math.min(system.thermalBreakWidth, Math.round(frameDepth * 0.45))
      : 0;
    const realGlassThickness = Math.max(6, Math.min(isSlidingSystem ? 28 : 42, unit.glassThickness || 24));
    const sashFaceW = isSlidingSystem
      ? Math.max(46, Math.min(72, Math.round(frameW * 0.96)))
      : Math.max(54, Math.min(82, Math.round(frameW * 0.95)));

    const group = new THREE.Group();
    groupRef.current = group;
    const s = scale * 5;
    const isExterior = unit.viewPerspective === 'exterior';
    group.scale.set(isExterior ? -s : s, s, s);

    const centerX = unit.width / 2;
    const centerY = unit.height / 2;

    const createProfile = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      opts?: {
        isSash?: boolean;
        isThreshold?: boolean;
        orientation?: 'horizontal' | 'vertical';
        addFlange?: boolean;
        flangeSide?: 'top' | 'bottom' | 'left' | 'right';
      }
    ) => {
      const pGroup = new THREE.Group();
      const isSash = opts?.isSash ?? false;
      const isThresholdProfile = opts?.isThreshold ?? false;
      const currentMat = isThresholdProfile ? thresholdMaterial : profileMaterial;

      const localThermal = !isThresholdProfile && thermalBreakW > 0
        ? Math.min(thermalBreakW, Math.round(d * 0.46))
        : 0;

      if (localThermal > 0) {
        // 3-layer thermal-break sandwich: Inner Alu | Polyamide PA66 Strip | Outer Alu
        const shellD = Math.max(6, (d - localThermal) / 2);

        const backShell = new THREE.Mesh(new THREE.BoxGeometry(w, h, shellD), currentMat);
        backShell.position.z = -localThermal / 2 - shellD / 2;
        backShell.castShadow = true;
        backShell.receiveShadow = true;
        pGroup.add(backShell);

        // Slightly inset polyamide core so dark thermal strip reads clearly on edges
        const coreW = Math.max(1, w - 0.8);
        const coreH = Math.max(1, h - 0.8);
        const core = new THREE.Mesh(new THREE.BoxGeometry(coreW, coreH, localThermal + 0.2), thermalBreakMaterial);
        core.castShadow = true;
        core.receiveShadow = true;
        pGroup.add(core);

        const frontShell = new THREE.Mesh(new THREE.BoxGeometry(w, h, shellD), currentMat);
        frontShell.position.z = localThermal / 2 + shellD / 2;
        frontShell.castShadow = true;
        frontShell.receiveShadow = true;
        pGroup.add(frontShell);
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), currentMat);
        body.castShadow = true;
        body.receiveShadow = true;
        pGroup.add(body);
      }

      // Subtle architectural rebate / glazing bead step
      if (!isThresholdProfile) {
        const stepD = Math.max(4, d * (isFlushFrame && isSash ? 0.14 : 0.2));
        const stepW = isSash ? Math.max(1, w - 8) : Math.max(1, w - 12);
        const stepH = isSash ? Math.max(1, h - 8) : Math.max(1, h - 12);
        const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, stepD), currentMat);
        step.position.z = d / 2 + stepD / 2 - 1;
        pGroup.add(step);
      }

      // Optional perimeter renovation / plaster flange for 112/122/132/133/142 frame codes
      if (opts?.addFlange && !isThresholdProfile) {
        const flangeW = 18;
        const flangeD = 4;
        const fSide = opts.flangeSide;
        let fw = w;
        let fh = h;
        let fx = 0;
        let fy = 0;
        if (fSide === 'top') {
          fh = flangeW;
          fy = h / 2 + flangeW / 2;
        } else if (fSide === 'bottom') {
          fh = flangeW;
          fy = -(h / 2 + flangeW / 2);
        } else if (fSide === 'left') {
          fw = flangeW;
          fx = -(w / 2 + flangeW / 2);
          fh = h + flangeW * 2;
        } else if (fSide === 'right') {
          fw = flangeW;
          fx = w / 2 + flangeW / 2;
          fh = h + flangeW * 2;
        }
        const flangeMesh = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, flangeD), currentMat);
        flangeMesh.position.set(fx, fy, d / 2 + flangeD / 2);
        flangeMesh.castShadow = true;
        pGroup.add(flangeMesh);
      }

      pGroup.position.set(x, y, z);
      return pGroup;
    };

    const createGlassWithGasket = (gw: number, gh: number, thickness: number, gx: number, gy: number, gz: number) => {
      const gGroup = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(gw + 4, gh + 4, thickness), glassMaterial);
      gGroup.add(glass);

      // Thin EPDM gasket border framing the glass unit
      const gasketT = 4.5;
      const gasketD = thickness + 5;
      const topG = new THREE.Mesh(new THREE.BoxGeometry(gw + 4, gasketT, gasketD), gasketMaterial);
      topG.position.y = gh / 2;
      const botG = new THREE.Mesh(new THREE.BoxGeometry(gw + 4, gasketT, gasketD), gasketMaterial);
      botG.position.y = -gh / 2;
      const leftG = new THREE.Mesh(new THREE.BoxGeometry(gasketT, gh, gasketD), gasketMaterial);
      leftG.position.x = -gw / 2;
      const rightG = new THREE.Mesh(new THREE.BoxGeometry(gasketT, gh, gasketD), gasketMaterial);
      rightG.position.x = gw / 2;
      gGroup.add(topG, botG, leftG, rightG);

      gGroup.position.set(gx, gy, gz);
      return gGroup;
    };

    const createHandle = (x: number, y: number, z: number, isLeft: boolean) => {
      const hGroup = new THREE.Group();
      const baseGeo = new THREE.BoxGeometry(15, 45, 8);
      const base = new THREE.Mesh(baseGeo, hardwareMaterial);
      hGroup.add(base);
      const handleGeo = new THREE.BoxGeometry(isLeft ? 50 : -50, 10, 10);
      const handle = new THREE.Mesh(handleGeo, hardwareMaterial);
      handle.position.set(isLeft ? 15 : -15, 0, 15);
      hGroup.add(handle);
      const connGeo = new THREE.CylinderGeometry(4, 4, 15, 12);
      const conn = new THREE.Mesh(connGeo, hardwareMaterial);
      conn.rotation.x = Math.PI / 2;
      conn.position.z = 8;
      hGroup.add(conn);
      hGroup.position.set(x, y, z);
      return hGroup;
    };

    const createHinge = (x: number, y: number, z: number) => {
      const hingeGeo = new THREE.CylinderGeometry(5, 5, 32, 16);
      const hinge = new THREE.Mesh(hingeGeo, hardwareMaterial);
      hinge.position.set(x, y, z);
      return hinge;
    };

    const createOpeningSymbol = (gw: number, gh: number, type: string, x: number, y: number, z: number) => {
      const sGroup = new THREE.Group();
      const dashZ = z + 2.5;
      const hw = gw / 2;
      const hh = gh / 2;

      const addLine = (points: THREE.Vector3[], dashed = true) => {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, symbolMaterial);
        if (dashed) line.computeLineDistances();
        sGroup.add(line);
      };

      if (type.includes('sliding')) {
        const arrowLen = gw * 0.3;
        addLine([
          new THREE.Vector3(-arrowLen / 2, 0, 0),
          new THREE.Vector3(arrowLen / 2, 0, 0),
          new THREE.Vector3(arrowLen / 2 - 20, 15, 0),
          new THREE.Vector3(arrowLen / 2, 0, 0),
          new THREE.Vector3(arrowLen / 2 - 20, -15, 0),
        ], false);
      } else {
        if (type.includes('left')) {
          addLine([new THREE.Vector3(-hw, -hh, 0), new THREE.Vector3(hw, 0, 0), new THREE.Vector3(-hw, hh, 0)]);
        } else if (type.includes('right')) {
          addLine([new THREE.Vector3(hw, -hh, 0), new THREE.Vector3(-hw, 0, 0), new THREE.Vector3(hw, hh, 0)]);
        }

        if (type.includes('tilt')) {
          addLine([new THREE.Vector3(-hw, -hh, 0), new THREE.Vector3(0, hh, 0), new THREE.Vector3(hw, -hh, 0)]);
        }
      }

      sGroup.position.set(x, y, dashZ);
      return sGroup;
    };

    const bottomFw = unit.hasThreshold ? Math.min(18, frameW) : frameW;
    let slidingPaneIdx = 0;

    const buildModel = (node: WindowNode, xOffset: number, yOffset: number, w: number, h: number) => {
      if (node.type === 'container' && node.children && node.children.length === 2 && node.splitRatio) {
        const isVert = node.direction === 'vertical';
        const avail = isVert ? w - frameW : h - frameW;
        const s1 = avail * node.splitRatio[0];
        const s2 = avail * node.splitRatio[1];
        const mx = isVert ? xOffset + s1 : xOffset;
        const my = isVert ? yOffset : yOffset + s1;
        const mw = isVert ? frameW : w;
        const mh = isVert ? h : frameW;
        group.add(createProfile(mw, mh, frameDepth, mx + mw / 2 - centerX, centerY - (my + mh / 2), 0));
        buildModel(node.children[0], xOffset, yOffset, isVert ? s1 : w, isVert ? h : s1);
        buildModel(node.children[1], isVert ? xOffset + s1 + frameW : xOffset, isVert ? yOffset : yOffset + s1 + frameW, isVert ? s2 : w, isVert ? h : s2);
      } else {
        if (node.type === 'void') return;
        const isOpening = node.openingType && node.openingType !== 'fixed';

        const leftFw = xOffset === 0 ? frameW : 0;
        const rightFw = (xOffset + w >= unit.width - 1) ? frameW : 0;
        const topFw = yOffset === 0 ? frameW : 0;
        const currentBottomFw = (yOffset + h >= unit.height - 1) ? bottomFw : 0;

        const daylightX = xOffset + leftFw;
        const daylightY = yOffset + topFw;
        const daylightW = Math.max(0, w - leftFw - rightFw);
        const daylightH = Math.max(0, h - topFw - currentBottomFw);

        if (isOpening) {
          let zPos = 0;
          if (isSlidingSystem) {
            // Offset alternating sliding sashes onto front/rear tracks inside the deep frame cavity
            const trackOffset = Math.max(10, (frameDepth - sashDepth) / 2 - 4);
            zPos = slidingPaneIdx % 2 === 0 ? trackOffset : -trackOffset;
            slidingPaneIdx += 1;
          } else {
            // Hinged sash projects slightly forward unless flush frame code (e.g. 103) is chosen
            zPos = isFlushFrame
              ? (sashDepth - frameDepth) / 2
              : Math.max(6, (sashDepth - frameDepth) + 6);
          }

          group.add(createProfile(daylightW, sashFaceW, sashDepth, daylightX + daylightW / 2 - centerX, centerY - (daylightY + sashFaceW / 2), zPos, { isSash: true }));
          group.add(createProfile(daylightW, sashFaceW, sashDepth, daylightX + daylightW / 2 - centerX, centerY - (daylightY + daylightH - sashFaceW / 2), zPos, { isSash: true }));
          group.add(createProfile(sashFaceW, daylightH, sashDepth, daylightX + sashFaceW / 2 - centerX, centerY - (daylightY + daylightH / 2), zPos, { isSash: true }));
          group.add(createProfile(sashFaceW, daylightH, sashDepth, daylightX + daylightW - sashFaceW / 2 - centerX, centerY - (daylightY + daylightH / 2), zPos, { isSash: true }));

          const gw = Math.max(10, daylightW - 2 * sashFaceW);
          const gh = Math.max(10, daylightH - 2 * sashFaceW);
          const gx = daylightX + daylightW / 2 - centerX;
          const gy = centerY - (daylightY + daylightH / 2);
          const gz = zPos;

          group.add(createGlassWithGasket(gw, gh, realGlassThickness, gx, gy, gz));

          const faceZ = zPos + sashDepth / 2 + 4;
          if (node.openingType) {
            group.add(createOpeningSymbol(gw, gh, node.openingType, gx, gy, faceZ));
          }

          if (node.openingType?.includes('sliding')) {
            group.add(createHandle(gx - gw / 2 + 20, gy, faceZ + 8, false));
          } else if (node.openingType?.includes('left')) {
            group.add(createHandle(gx + gw / 2 - 10, gy, faceZ + 8, true));
            group.add(createHinge(gx - gw / 2 - 16, gy + gh / 2 - 45, faceZ));
            group.add(createHinge(gx - gw / 2 - 16, gy - gh / 2 + 45, faceZ));
          } else if (node.openingType?.includes('right')) {
            group.add(createHandle(gx - gw / 2 + 10, gy, faceZ + 8, false));
            group.add(createHinge(gx + gw / 2 + 16, gy + gh / 2 - 45, faceZ));
            group.add(createHinge(gx + gw / 2 + 16, gy - gh / 2 + 45, faceZ));
          } else if (node.openingType === 'tilt') {
            group.add(createHandle(gx, gy - gh / 2 + 10, faceZ + 8, false));
            group.add(createHinge(gx - gw / 2 + 40, gy - gh / 2 - 16, faceZ));
            group.add(createHinge(gx + gw / 2 - 40, gy - gh / 2 - 16, faceZ));
          }
        } else {
          const gx = daylightX + daylightW / 2 - centerX;
          const gy = centerY - (daylightY + daylightH / 2);
          group.add(createGlassWithGasket(daylightW, daylightH, realGlassThickness, gx, gy, 0));
        }
      }
    };

    // Outer frame using real frameWidth, frameDepth, thermal break & flange options
    group.add(createProfile(unit.width, frameW, frameDepth, 0, centerY - frameW / 2, 0, { addFlange: hasFlange, flangeSide: 'top' }));

    if (unit.hasThreshold) {
      group.add(createProfile(unit.width, bottomFw, frameDepth, 0, -(centerY - bottomFw / 2), 0, { isThreshold: true }));
    } else {
      group.add(createProfile(unit.width, frameW, frameDepth, 0, -(centerY - frameW / 2), 0, { addFlange: hasFlange, flangeSide: 'bottom' }));
    }

    const lrHeight = unit.hasThreshold ? unit.height - bottomFw : unit.height;
    const lrY = unit.hasThreshold ? (bottomFw / 2) : 0;
    group.add(createProfile(frameW, lrHeight, frameDepth, -(centerX - frameW / 2), lrY, 0, { addFlange: hasFlange, flangeSide: 'left' }));
    group.add(createProfile(frameW, lrHeight, frameDepth, (centerX - frameW / 2), lrY, 0, { addFlange: hasFlange, flangeSide: 'right' }));

    // Dual stainless sliding rails visible inside deep sliding frames
    if (isSlidingSystem) {
      const railSpanW = Math.max(50, unit.width - frameW * 2);
      const railZOffset = Math.max(12, frameDepth * 0.24);
      [-railZOffset, railZOffset].forEach((rz) => {
        const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(railSpanW, 7, 6), railMaterial);
        bottomRail.position.set(0, -(centerY - bottomFw - 3.5), rz);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(railSpanW, 6, 6), railMaterial);
        topRail.position.set(0, centerY - frameW - 3, rz);
        group.add(bottomRail, topRail);
      });
    }

    buildModel(unit.rootNode, 0, 0, unit.width, unit.height);
    scene.add(group);

    const animate = () => {
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = (e.clientX - prevX) * 0.01;
      const deltaY = (e.clientY - prevY) * 0.005;
      group.rotation.y += deltaX;
      group.rotation.x = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, group.rotation.x + deltaY));
      prevX = e.clientX;
      prevY = e.clientY;
      onAngleChange?.(group.rotation.y);
    };
    const onMouseUp = () => { isDragging = false; };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (cameraRef.current) {
        cameraRef.current.position.z += e.deltaY * 0.6;
        const maxLimit = maxDim * 6;
        const minLimit = maxDim * 0.8;
        cameraRef.current.position.z = Math.max(minLimit, Math.min(maxLimit, cameraRef.current.position.z));
      }
    };

    const containerEl = containerRef.current;
    containerEl.addEventListener('mousedown', onMouseDown);
    containerEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Initial render
    renderer.render(scene, camera);

    let snapTimer: any = null;
    if (onSnapshotReady) {
      snapTimer = setTimeout(() => {
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          const prevBg = sceneRef.current.background;
          sceneRef.current.background = new THREE.Color(0xffffff);
          rendererRef.current.render(sceneRef.current, cameraRef.current);
          const snap = rendererRef.current.domElement.toDataURL('image/png', 1.0);
          sceneRef.current.background = prevBg;
          rendererRef.current.render(sceneRef.current, cameraRef.current);
          if (snap && snap.length > 100) {
            onSnapshotReady(snap);
          }
        }
      }, 250);
    }

    return () => {
      if (snapTimer) clearTimeout(snapTimer);
      cancelAnimationFrame(animationFrameRef.current);
      containerEl.removeEventListener('mousedown', onMouseDown);
      containerEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      // Dispose geometries and materials to avoid GPU memory leaks across system switches
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      profileMaterial.dispose();
      thermalBreakMaterial.dispose();
      gasketMaterial.dispose();
      railMaterial.dispose();
      thresholdMaterial.dispose();
      glassMaterial.dispose();
      symbolMaterial.dispose();
      hardwareMaterial.dispose();
      if (rendererRef.current && containerEl) {
        try {
          containerEl.removeChild(rendererRef.current.domElement);
          rendererRef.current.dispose();
        } catch (e) {
          // ignore cleanup errors
        }
      }
    };
  }, [unit, system, backgroundColor]);

  return <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing select-none" />;
});

ThreeDPreview.displayName = 'ThreeDPreview';

export default ThreeDPreview;
