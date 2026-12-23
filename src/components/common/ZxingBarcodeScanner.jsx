import { BrowserMultiFormatReader } from '@zxing/browser';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

/**
 * Real-time webcam/mobile camera barcode scanner powered by @zxing/browser.
 * Exposes `captureFrame()` via ref so callers can also run Tesseract.js OCR on the live frame.
 */
const ZxingBarcodeScanner = forwardRef(function ZxingBarcodeScanner(
  { active, onBarcodeDetected, onError, cooldownMs = 1500, className = '' },
  ref
) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const lastScanRef = useRef({ code: '', time: 0 });
  const [statusMsg, setStatusMsg] = useState('');

  useImperativeHandle(ref, () => ({
    captureFrame: () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return null;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas;
    },
  }));

  useEffect(() => {
    if (!active) {
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const reader = new BrowserMultiFormatReader();

    const start = async () => {
      setStatusMsg('Starting camera...');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API is not supported in this browser or requires HTTPS.');
        }

        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          videoRef.current,
          (result) => {
            if (cancelled || !result) return;
            const code = result.getText()?.trim();
            if (!code) return;

            const now = Date.now();
            if (
              lastScanRef.current.code === code &&
              now - lastScanRef.current.time < cooldownMs
            ) {
              return;
            }
            lastScanRef.current = { code, time: now };
            onBarcodeDetected?.(code);
          }
        );

        if (cancelled) {
          controls.stop();
        } else {
          controlsRef.current = controls;
          setStatusMsg('');
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err?.message || 'Unable to access camera. Check browser permissions.';
          setStatusMsg(msg);
          onError?.(msg);
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
    };
  }, [active, cooldownMs, onBarcodeDetected, onError]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="h-full w-full object-cover"
      />
      {statusMsg && (
        <div className="absolute inset-x-3 bottom-3 rounded-lg bg-black/70 px-3 py-1.5 text-center text-xs text-white">
          {statusMsg}
        </div>
      )}
    </div>
  );
});

export default ZxingBarcodeScanner;
