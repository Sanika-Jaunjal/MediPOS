import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Animated 3D hyperlocal 6 KM radar beacon representing real-time pharmacy discovery
 * and live delivery tracking.
 */
export default function DeliveryPulseScene({ className = '' }) {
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

    const width = container.clientWidth || 240;
    const height = container.clientHeight || 160;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 3.3, 4.4);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0x2dd4bf, 2);
    dir.position.set(3, 5, 3);
    scene.add(dir);

    const group = new THREE.Group();
    scene.add(group);

    // Base radar rings
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x0d9488, transparent: true, opacity: 0.45 });
    [0.9, 1.55, 2.2].forEach((radius) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 8, 64), ringMat);
      r.rotation.x = Math.PI / 2;
      group.add(r);
    });

    // Expanding pulse ring
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.7 });
    const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.032, 12, 64), pulseMat);
    pulseRing.rotation.x = Math.PI / 2;
    group.add(pulseRing);

    // Center hub pin
    const pin = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x0d9488, emissive: 0x0f766e, emissiveIntensity: 0.5, roughness: 0.18, clearcoat: 1 })
    );
    pin.position.y = 0.45;
    group.add(pin);

    // Orbiting pharmacy beacon
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    group.add(beacon);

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
      pin.rotation.y = t * 1.1;
      pin.position.y = 0.45 + Math.sin(t * 2.2) * 0.1;

      const phase = (t * 0.55) % 1;
      const scale = 0.5 + phase * 3.2;
      pulseRing.scale.setScalar(scale);
      pulseMat.opacity = (1 - phase) * 0.65;

      beacon.position.set(Math.cos(t * 0.9) * 1.55, 0.2 + Math.sin(t * 2.5) * 0.05, Math.sin(t * 0.9) * 1.55);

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
