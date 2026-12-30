import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function getPalette(category = '', requiresPrescription = false) {
  const cat = String(category).toLowerCase();
  if (requiresPrescription) {
    return { shell: 0xd97706, emissive: 0x451a03, band: 0xfde68a, ring: 0xf59e0b };
  }
  if (cat.includes('antibiotic')) {
    return { shell: 0x0284c7, emissive: 0x082f49, band: 0x7dd3fc, ring: 0x38bdf8 };
  }
  if (cat.includes('cardiac')) {
    return { shell: 0xe11d48, emissive: 0x4c0519, band: 0xfda4af, ring: 0xf43f5e };
  }
  if (cat.includes('vitamin')) {
    return { shell: 0x16a34a, emissive: 0x052e16, band: 0x86efac, ring: 0x22c55e };
  }
  return { shell: 0x0d9488, emissive: 0x042f2e, band: 0x5eead4, ring: 0x14b8a6 };
}

/**
 * Interactive drag-to-rotate 3D medicine capsule showcase for ProductDetailPage.
 * Tinted dynamically based on the real medicine's category/schedule from the API.
 */
export default function MedicineShowcase3D({ category = '', requiresPrescription = false, showHint = true, className = '' }) {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const palette = getPalette(category, requiresPrescription);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0.35, 5.4);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 5, 5);
    scene.add(key);

    const accent = new THREE.PointLight(palette.ring, 2.4, 15);
    accent.position.set(-3.5, -1.5, 3);
    scene.add(accent);

    const stage = new THREE.Group();
    scene.add(stage);

    const cap = new THREE.Group();
    cap.rotation.z = -Math.PI / 4;
    stage.add(cap);

    const r = 0.72;
    const h = 0.82;

    const topMat = new THREE.MeshPhysicalMaterial({
      color: palette.shell,
      emissive: palette.emissive,
      emissiveIntensity: 0.3,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const botMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: palette.band,
      emissive: palette.ring,
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2,
    });

    const topCyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), topMat);
    topCyl.position.y = h / 2;
    const topDome = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), topMat);
    topDome.position.y = h;
    const botCyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), botMat);
    botCyl.position.y = -h / 2;
    const botDome = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), botMat);
    botDome.position.y = -h;
    const band = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.04, 16, 48), bandMat);
    band.rotation.x = Math.PI / 2;

    cap.add(topCyl, topDome, botCyl, botDome, band);

    // Pedestal halo rings
    const haloMat = new THREE.MeshBasicMaterial({
      color: palette.ring,
      transparent: true,
      opacity: 0.35,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.018, 12, 64), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -1.35;
    stage.add(halo);

    const halo2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.01, 12, 64),
      new THREE.MeshBasicMaterial({ color: palette.band, transparent: true, opacity: 0.22 })
    );
    halo2.rotation.x = Math.PI / 2;
    halo2.position.y = -1.35;
    stage.add(halo2);

    // Drag-to-spin interaction
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;

    const onDown = (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      velX = dx * 0.012;
      velY = dy * 0.01;
      cap.rotation.y += velX;
      cap.rotation.x += velY;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => { isDragging = false; };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const hh = entry.contentRect.height;
        if (w > 0 && hh > 0) {
          camera.aspect = w / hh;
          camera.updateProjectionMatrix();
          renderer.setSize(w, hh);
        }
      }
    });
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      cap.position.y = Math.sin(t * 1.4) * 0.14;
      if (!isDragging) {
        cap.rotation.y += 0.008 + velX;
        cap.rotation.x += velY;
        velX *= 0.92;
        velY *= 0.92;
      }
      halo.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
      halo2.scale.setScalar(1 + Math.cos(t * 1.3) * 0.05);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [category, requiresPrescription]);

  if (failed) return null;

  return (
    <div className={`relative select-none ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
      {showHint && (
        <span className="pointer-events-none absolute bottom-2 right-3 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200/80 backdrop-blur-xs">
          Drag to rotate 3D
        </span>
      )}
    </div>
  );
}
