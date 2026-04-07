import React, { useEffect, useRef, useState } from 'react';

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onClose: () => void;
}

type CameraState = 'starting' | 'ready' | 'error';

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>('starting');
  const [errorMsg, setErrorMsg] = useState('');
  const [capturing, setCapturing] = useState(false);

  /* ── Start camera ─────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setState('ready');
      } catch (err: any) {
        if (cancelled) return;
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setErrorMsg('Camera permission denied. Please allow camera access and try again.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setErrorMsg('No camera found on this device.');
        } else {
          setErrorMsg('Unable to access camera. ' + (err.message || ''));
        }
        setState('error');
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, []);

  /* ── Stop all tracks ──────────────────────────────────────── */
  function stopCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }

  function handleClose() {
    stopCamera();
    onClose();
  }

  /* ── Capture, resize, watermark, compress ─────────────────── */
  async function handleCapture() {
    const video = videoRef.current;
    if (!video || state !== 'ready') return;
    setCapturing(true);

    try {
      const srcW = video.videoWidth;
      const srcH = video.videoHeight;

      // 1. Calculate output dimensions (max 800×600)
      const MAX_W = 800;
      const MAX_H = 600;
      let outW = srcW;
      let outH = srcH;
      if (outW > MAX_W) { outH = Math.round(outH * MAX_W / outW); outW = MAX_W; }
      if (outH > MAX_H) { outW = Math.round(outW * MAX_H / outH); outH = MAX_H; }

      // 2. Draw frame to canvas at output size
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(video, 0, 0, outW, outH);

      // 3. Watermark — bottom-left
      const now = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      });
      const label = `KAVACH V1  |  ${now} IST`;
      const fontSize = Math.max(11, Math.round(outW * 0.018));
      ctx.font = `bold ${fontSize}px monospace`;

      const metrics = ctx.measureText(label);
      const padX = 8;
      const padY = 5;
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + padY * 2;
      const x = 8;
      const y = outH - boxH - 8;

      // Semi-transparent background
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x, y, boxW, boxH);

      // Text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x + padX, y + padY + fontSize - 2);

      // 4. Compress to JPEG @ 0.7
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          b => (b ? resolve(b) : reject(new Error('Canvas toBlob failed'))),
          'image/jpeg',
          0.7
        );
      });

      const filename = `kavach_${Date.now()}.jpg`;
      const file = new File([blob], filename, { type: 'image/jpeg' });

      stopCamera();
      onCapture(file);
    } catch {
      setCapturing(false);
    }
  }

  /* ── Render ───────────────────────────────────────────────── */
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Close button — top right */}
      <button
        onClick={handleClose}
        className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-black/50 text-white"
        aria-label="Close camera"
      >
        <span className="material-symbols-outlined text-[22px]">close</span>
      </button>

      {/* Video preview */}
      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {state === 'starting' && (
          <p className="text-gray-400 text-sm animate-pulse">Starting camera…</p>
        )}

        {state === 'error' && (
          <div className="text-center px-6">
            <span className="material-symbols-outlined text-red-400 text-[48px]">
              no_photography
            </span>
            <p className="mt-3 text-red-400 text-sm">{errorMsg}</p>
            <button
              onClick={handleClose}
              className="mt-4 px-5 py-2 rounded-lg bg-gray-800 text-white text-sm"
            >
              Go Back
            </button>
          </div>
        )}

        {/* Video always rendered so ref is available; hidden until ready */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${state === 'ready' ? 'block' : 'hidden'}`}
        />
      </div>

      {/* Controls — bottom bar */}
      {state === 'ready' && (
        <div className="flex items-center justify-between px-10 py-6 bg-black/70">
          {/* Cancel */}
          <button
            onClick={handleClose}
            className="text-white text-sm opacity-70 hover:opacity-100"
          >
            Cancel
          </button>

          {/* Shutter */}
          <button
            onClick={handleCapture}
            disabled={capturing}
            className="w-16 h-16 rounded-full border-4 border-white bg-white/20 flex items-center justify-center disabled:opacity-50"
            aria-label="Capture photo"
          >
            {capturing ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="w-12 h-12 rounded-full bg-white" />
            )}
          </button>

          {/* Placeholder to keep shutter centred */}
          <div className="w-12" />
        </div>
      )}
    </div>
  );
};

export default CameraCapture;
