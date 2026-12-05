'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.28, 'rgba(224, 242, 254, 0.85)');
    gradient.addColorStop(0.65, 'rgba(147, 197, 253, 0.22)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function ParticleAuraCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    if (!isSoftwareGl) {
      document.documentElement.classList.add('gpu-accelerated');
    } else {
      document.documentElement.classList.remove('gpu-accelerated');
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050814, 0.032);

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 120);
    camera.position.set(0, 0, 18);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    container.appendChild(renderer.domElement);

    // Studio environment reflection for faceted crystal nodes
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm/cool atmospheric lighting for crystals
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    keyLight.position.set(10, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa78bfa, 1.0);
    rimLight.position.set(-12, -8, 6);
    scene.add(rimLight);

    // 1. Luminous Aura Stardust Particles (THREE.Points)
    const particleCount = 620;
    const basePositions = new Float32Array(particleCount * 3);
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const phases = new Float32Array(particleCount);

    const palette = [
      new THREE.Color('#60a5fa'), // Sapphire
      new THREE.Color('#2dd4bf'), // Aurora Teal
      new THREE.Color('#818cf8'), // Cool Indigo
      new THREE.Color('#38bdf8'), // Ice Cyan
      new THREE.Color('#c084fc'), // Soft Aura Violet
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const radius = 5 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = radius * Math.sin(phi) * Math.cos(theta) * 1.35;
      const y = radius * Math.sin(phi) * Math.sin(theta) * 0.9;
      const z = (Math.random() - 0.5) * 24 - 2;

      basePositions[i3] = x;
      basePositions[i3 + 1] = y;
      basePositions[i3 + 2] = z;

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      phases[i] = Math.random() * Math.PI * 2;

      const pick = palette[i % palette.length];
      _color.copy(pick);
      _color.offsetHSL(
        (Math.random() - 0.5) * 0.03,
        0,
        (Math.random() - 0.5) * 0.1
      );
      colors[i3] = _color.r;
      colors[i3 + 1] = _color.g;
      colors[i3 + 2] = _color.b;
    }

    const pointsGeometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    pointsGeometry.setAttribute('position', posAttr);
    pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleTexture = createSoftParticleTexture();
    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.36,
      map: particleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const particleCloud = new THREE.Points(pointsGeometry, pointsMaterial);
    scene.add(particleCloud);

    // 2. Floating Faceted 3D Crystal Nodes (THREE.InstancedMesh)
    const crystalCount = 44;
    const crystalGeo = new THREE.OctahedronGeometry(0.16, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15,
      transparent: true,
      opacity: 0.72,
    });

    const crystalMesh = new THREE.InstancedMesh(
      crystalGeo,
      crystalMat,
      crystalCount
    );
    crystalMesh.frustumCulled = false;

    const crystalData: Array<{
      x: number;
      y: number;
      z: number;
      rx: number;
      ry: number;
      scale: number;
      speed: number;
      phase: number;
    }> = [];

    for (let i = 0; i < crystalCount; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.5) * 20;
      const z = (Math.random() - 0.5) * 16 - 4;
      const scale = 0.65 + Math.random() * 1.15;
      crystalData.push({
        x,
        y,
        z,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        scale,
        speed: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(crystalData[i].rx, crystalData[i].ry, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      crystalMesh.setMatrixAt(i, _dummy.matrix);

      _color.copy(palette[i % palette.length]);
      crystalMesh.setColorAt(i, _color);
    }
    crystalMesh.instanceMatrix.needsUpdate = true;
    if (crystalMesh.instanceColor) crystalMesh.instanceColor.needsUpdate = true;
    crystalMesh.computeBoundingSphere();
    scene.add(crystalMesh);

    // 3. Subtle Constellation Filaments linking nearby crystals
    const filamentPairs: number[] = [];
    for (let i = 0; i < crystalCount; i++) {
      for (let j = i + 1; j < crystalCount; j++) {
        const dx = crystalData[i].x - crystalData[j].x;
        const dy = crystalData[i].y - crystalData[j].y;
        const dz = crystalData[i].z - crystalData[j].z;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < 38) {
          filamentPairs.push(
            crystalData[i].x,
            crystalData[i].y,
            crystalData[i].z,
            crystalData[j].x,
            crystalData[j].y,
            crystalData[j].z
          );
        }
      }
    }

    const filamentGeo = new THREE.BufferGeometry();
    filamentGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(filamentPairs), 3)
    );
    const filamentMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const filaments = new THREE.LineSegments(filamentGeo, filamentMat);
    scene.add(filaments);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      smoothX = THREE.MathUtils.damp(smoothX, pointerX, 2.4, delta);
      smoothY = THREE.MathUtils.damp(smoothY, pointerY, 2.4, delta);

      camera.position.x = smoothX * 1.4;
      camera.position.y = -smoothY * 0.9;
      camera.lookAt(0, 0, -2);

      // Gentle orbital drift & wave undulation on stardust
      particleCloud.rotation.y = elapsed * 0.022;
      particleCloud.rotation.x = Math.sin(elapsed * 0.08) * 0.04;

      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const ph = phases[i];
        arr[i3 + 1] =
          basePositions[i3 + 1] + Math.sin(elapsed * 0.45 + ph) * 0.35;
      }
      posAttr.needsUpdate = true;

      // Update tumbling crystal nodes
      for (let i = 0; i < crystalCount; i++) {
        const c = crystalData[i];
        const bobY = Math.sin(elapsed * c.speed + c.phase) * 0.32;
        _dummy.position.set(c.x, c.y + bobY, c.z);
        _dummy.rotation.set(
          c.rx + elapsed * c.speed * 0.35,
          c.ry + elapsed * c.speed * 0.48,
          0
        );
        _dummy.scale.setScalar(c.scale);
        _dummy.updateMatrix();
        crystalMesh.setMatrixAt(i, _dummy.matrix);
      }
      crystalMesh.instanceMatrix.needsUpdate = true;

      filaments.rotation.y = Math.sin(elapsed * 0.05) * 0.02;

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      pointsGeometry.dispose();
      pointsMaterial.dispose();
      particleTexture.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      filamentGeo.dispose();
      filamentMat.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
