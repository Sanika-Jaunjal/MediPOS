import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Interactive 3D hero scene featuring a glossy two-tone medical capsule,
 * orbiting molecular nodes, glowing rings, a floating 3D medical cross,
 * and gentle ambient particles with smooth cursor parallax.
 */
export default function HeroMedScene({ className = '' }) {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 7.6);

    // Three-point clinical studio lighting
    scene.add(new THREE.AmbientLight(0xdffcf7, 0.75));
    const keyLight = new THREE.DirectionalLight(0x5eead4, 2.4);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xffffff, 1.4, 20);
    warmFill.position.set(-2, 4, 4);
    scene.add(warmFill);

    const emeraldGlow = new THREE.PointLight(0x10b981, 2.2, 14);
    emeraldGlow.position.set(2.5, -2.5, 2.5);
    scene.add(emeraldGlow);

    // Master floating group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Main glossy two-tone 3D capsule
    const capsuleGroup = new THREE.Group();
    capsuleGroup.rotation.z = -Math.PI / 5;
    capsuleGroup.rotation.x = 0.25;
    rootGroup.add(capsuleGroup);

    const capRadius = 0.92;
    const halfLen = 1.05;

    const tealShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      emissive: 0x042f2e,
      emissiveIntensity: 0.35,
      metalness: 0.12,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
    });

    const pearlShellMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0fdfa,
      emissive: 0x134e4a,
      emissiveIntensity: 0.08,
      metalness: 0.05,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.94,
    });

    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    });

    // Top teal half
    const topCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(capRadius, capRadius, halfLen, 48, 1),
      tealShellMat
    );
    topCyl.position.y = halfLen / 2;
    capsuleGroup.add(topCyl);

    const topDome = new THREE.Mesh(
      new THREE.SphereGeometry(capRadius, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2),
      tealShellMat
    );
    topDome.position.y = halfLen;
    capsuleGroup.add(topDome);

    // Bottom pearl half
    const botCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(capRadius, capRadius, halfLen, 48, 1),
      pearlShellMat
    );
    botCyl.position.y = -halfLen / 2;
    capsuleGroup.add(botCyl);

    const botDome = new THREE.Mesh(
      new THREE.SphereGeometry(capRadius, 48, 28, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      pearlShellMat
    );
    botDome.position.y = -halfLen;
    capsuleGroup.add(botDome);

    // Metallic luminous seam ring
    const seamRing = new THREE.Mesh(
      new THREE.TorusGeometry(capRadius + 0.015, 0.055, 20, 64),
      bandMat
    );
    seamRing.rotation.x = Math.PI / 2;
    capsuleGroup.add(seamRing);

    // Inner glowing microspheres visible inside/around seam
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });

    // Orbiting dual tilted rings
    const ringGeo1 = new THREE.TorusGeometry(2.35, 0.024, 16, 100);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.65,
      metalness: 0.6,
      roughness: 0.2,
    });
    const orbitRing1 = new THREE.Mesh(ringGeo1, ringMat1);
    orbitRing1.rotation.set(Math.PI / 2.6, 0.3, 0);
    rootGroup.add(orbitRing1);

    const ringGeo2 = new THREE.TorusGeometry(2.85, 0.016, 16, 100);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.42,
      metalness: 0.5,
      roughness: 0.25,
    });
    const orbitRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    orbitRing2.rotation.set(-Math.PI / 3.1, -0.5, 0.4);
    rootGroup.add(orbitRing2);

    // Orbiting molecular spheres on Ring 1 & Ring 2
    const nodeGeo = new THREE.SphereGeometry(0.16, 24, 24);
    const smallNodeGeo = new THREE.SphereGeometry(0.095, 20, 20);
    const orbitNodes = [];
    for (let i = 0; i < 6; i++) {
      const mat = i % 2 === 0 ? coreMat : new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6,
        roughness: 0.15,
        clearcoat: 1,
      });
      const mesh = new THREE.Mesh(i % 2 === 0 ? nodeGeo : smallNodeGeo, mat);
      const radius = i % 2 === 0 ? 2.35 : 2.85;
      const angle = (i / 6) * Math.PI * 2;
      const parentRing = i % 2 === 0 ? orbitRing1 : orbitRing2;
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      parentRing.add(mesh);
      orbitNodes.push({ mesh, angle, radius });
    }

    // Floating 3D mini rounded medical cross
    const crossGroup = new THREE.Group();
    const crossMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      clearcoat: 0.9,
      metalness: 0.15,
    });
    const barGeoH = new THREE.BoxGeometry(0.82, 0.28, 0.2);
    const barGeoV = new THREE.BoxGeometry(0.28, 0.82, 0.2);
    crossGroup.add(new THREE.Mesh(barGeoH, crossMat));
    crossGroup.add(new THREE.Mesh(barGeoV, crossMat));
    crossGroup.position.set(-2.05, 1.55, 0.7);
    rootGroup.add(crossGroup);

    // Floating miniature secondary pill
    const miniPill = new THREE.Group();
    const miniMatA = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
      roughness: 0.18,
      clearcoat: 1,
    });
    const miniGeoTop = new THREE.CapsuleGeometry(0.26, 0.42, 16, 24);
    miniPill.add(new THREE.Mesh(miniGeoTop, miniMatA));
    miniPill.position.set(2.25, -1.35, 0.5);
    miniPill.rotation.set(0.5, 0.2, Math.PI / 3);
    rootGroup.add(miniPill);

    // Ambient floating bioluminescent particles
    const particleCount = 70;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5.0 - 1.0;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x99f6e4,
      size: 0.065,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Pointer parallax tracking
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Responsive sizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReduced) {
        capsuleGroup.position.y = Math.sin(t * 1.1) * 0.22;
        capsuleGroup.rotation.y = t * 0.42;
        capsuleGroup.rotation.x = 0.25 + Math.sin(t * 0.6) * 0.1;

        orbitRing1.rotation.z = t * 0.25;
        orbitRing2.rotation.z = -t * 0.18;

        crossGroup.position.y = 1.55 + Math.sin(t * 1.4 + 1.2) * 0.2;
        crossGroup.rotation.y = t * 0.65;
        crossGroup.rotation.x = Math.sin(t * 0.8) * 0.25;

        miniPill.position.y = -1.35 + Math.sin(t * 1.3 + 2.4) * 0.18;
        miniPill.rotation.y = -t * 0.5;
        miniPill.rotation.x = 0.5 + Math.cos(t * 0.7) * 0.2;

        particles.rotation.y = t * 0.04;
      }

      // Smooth cursor parallax
      rootGroup.rotation.y += (pointer.x * 0.28 - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (pointer.y * 0.16 - rootGroup.rotation.x) * 0.05;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className="h-44 w-44 rounded-full bg-gradient-to-br from-teal-400/40 to-cyan-400/20 blur-2xl" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}
