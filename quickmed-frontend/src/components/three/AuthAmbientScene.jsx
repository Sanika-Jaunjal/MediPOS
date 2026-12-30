import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Gently rotating 3D molecular double-helix scene used on the Auth split panel.
 */
export default function AuthAmbientScene({ className = '' }) {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0, 9.2);

    scene.add(new THREE.AmbientLight(0xccfbf1, 0.7));
    const l1 = new THREE.DirectionalLight(0x2dd4bf, 2.2);
    l1.position.set(4, 6, 4);
    scene.add(l1);
    const l2 = new THREE.DirectionalLight(0x38bdf8, 1.8);
    l2.position.set(-4, -5, 3);
    scene.add(l2);

    const helix = new THREE.Group();
    helix.rotation.z = 0.28;
    scene.add(helix);

    const sphereGeo = new THREE.SphereGeometry(0.18, 20, 20);
    const matA = new THREE.MeshPhysicalMaterial({ color: 0x2dd4bf, emissive: 0x0d9488, emissiveIntensity: 0.55, roughness: 0.18, clearcoat: 1 });
    const matB = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.18, clearcoat: 1 });
    const bondMat = new THREE.MeshBasicMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.35 });

    const pairs = 18;
    const radius = 1.45;
    const stepY = 0.38;

    for (let i = 0; i < pairs; i++) {
      const y = (i - pairs / 2) * stepY;
      const angle = i * 0.45;
      const x1 = Math.cos(angle) * radius;
      const z1 = Math.sin(angle) * radius;
      const x2 = Math.cos(angle + Math.PI) * radius;
      const z2 = Math.sin(angle + Math.PI) * radius;

      const s1 = new THREE.Mesh(sphereGeo, matA);
      s1.position.set(x1, y, z1);
      const s2 = new THREE.Mesh(sphereGeo, matB);
      s2.position.set(x2, y, z2);
      helix.add(s1, s2);

      const rungGeo = new THREE.CylinderGeometry(0.028, 0.028, radius * 2, 8);
      const rung = new THREE.Mesh(rungGeo, bondMat);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      helix.add(rung);
    }

    const ro = new ResizeObserver((entries) => {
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
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      helix.rotation.y = t * 0.35;
      helix.position.y = Math.sin(t * 0.9) * 0.18;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  if (failed) return null;

  return <div ref={containerRef} className={`w-full h-full pointer-events-none select-none ${className}`} aria-hidden="true" />;
}
