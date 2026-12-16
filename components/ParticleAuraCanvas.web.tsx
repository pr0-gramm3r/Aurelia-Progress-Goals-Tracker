import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const transformObject = new THREE.Object3D();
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

export function ParticleAuraCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050814, 0.032);

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 120);
    camera.position.set(0, 0, 18);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.pointerEvents = 'none';

    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    keyLight.position.set(10, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa78bfa, 1.1);
    rimLight.position.set(-12, -8, 6);
    scene.add(rimLight);

    const particleCount = 560;
    const basePositions = new Float32Array(particleCount * 3);
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const phases = new Float32Array(particleCount);

    const palette = [
      new THREE.Color('#60a5fa'),
      new THREE.Color('#2dd4bf'),
      new THREE.Color('#818cf8'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#c084fc'),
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

      _color.copy(palette[i % palette.length]);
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

    // Floating Faceted 3D Crystal Nodes
    const crystalCount = 42;
    const crystalGeo = new THREE.OctahedronGeometry(0.18, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.78,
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

      transformObject.position.set(x, y, z);
      transformObject.rotation.set(crystalData[i].rx, crystalData[i].ry, 0);
      transformObject.scale.setScalar(scale);
      transformObject.updateMatrix();
      crystalMesh.setMatrixAt(i, transformObject.matrix);

      _color.copy(palette[i % palette.length]);
      crystalMesh.setColorAt(i, _color);
    }
    crystalMesh.instanceMatrix.needsUpdate = true;
    if (crystalMesh.instanceColor) crystalMesh.instanceColor.needsUpdate = true;
    scene.add(crystalMesh);

    const filamentPairs: number[] = [];
    for (let i = 0; i < crystalCount; i++) {
      for (let j = i + 1; j < crystalCount; j++) {
        const dx = crystalData[i].x - crystalData[j].x;
        const dy = crystalData[i].y - crystalData[j].y;
        const dz = crystalData[i].z - crystalData[j].z;
        if (dx * dx + dy * dy + dz * dz < 38) {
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
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const filaments = new THREE.LineSegments(filamentGeo, filamentMat);
    scene.add(filaments);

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
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      smoothX = THREE.MathUtils.damp(smoothX, pointerX, 2.4, delta);
      smoothY = THREE.MathUtils.damp(smoothY, pointerY, 2.4, delta);

      camera.position.x = smoothX * 1.4;
      camera.position.y = -smoothY * 0.9;
      camera.lookAt(0, 0, -2);

      particleCloud.rotation.y = elapsed * 0.022;
      particleCloud.rotation.x = Math.sin(elapsed * 0.08) * 0.04;

      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] =
          basePositions[i3 + 1] + Math.sin(elapsed * 0.45 + phases[i]) * 0.35;
      }
      posAttr.needsUpdate = true;

      for (let i = 0; i < crystalCount; i++) {
        const c = crystalData[i];
        const bobY = Math.sin(elapsed * c.speed + c.phase) * 0.32;
        transformObject.position.set(c.x, c.y + bobY, c.z);
        transformObject.rotation.set(
          c.rx + elapsed * c.speed * 0.35,
          c.ry + elapsed * c.speed * 0.48,
          0
        );
        transformObject.scale.setScalar(c.scale);
        transformObject.updateMatrix();
        crystalMesh.setMatrixAt(i, transformObject.matrix);
      }
      crystalMesh.instanceMatrix.needsUpdate = true;

      filaments.rotation.y = Math.sin(elapsed * 0.05) * 0.02;

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      pointsGeometry.dispose();
      pointsMaterial.dispose();
      particleTexture.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      filamentGeo.dispose();
      filamentMat.dispose();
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
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    />
  );
}
