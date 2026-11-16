"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./button";

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function ImageCropModal({
  file,
  aspect = 16 / 9,
  outputWidth = 1280,
  title = "Choose the cover area",
  description = "Drag the picture to choose what shows on your project card.",
  onCancel,
  onConfirm,
}: {
  file: File;
  aspect?: number;
  outputWidth?: number;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [src, setSrc] = useState<string>();
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    function measure() {
      if (frameRef.current) setFrame({ w: frameRef.current.clientWidth, h: frameRef.current.clientHeight });
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const ready = natural.w > 0 && frame.w > 0;
  const scale = ready ? Math.max(frame.w / natural.w, frame.h / natural.h) : 1;
  const dispW = natural.w * scale;
  const dispH = natural.h * scale;
  const x = clamp(pos.x, frame.w - dispW, 0);
  const y = clamp(pos.y, frame.h - dispH, 0);

  function onLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    setNatural({ w, h });
    const s = frame.w > 0 ? Math.max(frame.w / w, frame.h / h) : 1;
    setPos({ x: (frame.w - w * s) / 2, y: (frame.h - h * s) / 2 });
  }

  async function confirm() {
    const img = imgRef.current;
    if (!img || !ready) return;
    setBusy(true);
    setError(undefined);
    try {
      const sw = frame.w / scale;
      const sh = frame.h / scale;
      const outW = Math.min(outputWidth, Math.round(sw));
      const outH = Math.round((outW * frame.h) / frame.w);
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("NO_CANVAS");
      ctx.drawImage(img, -x / scale, -y / scale, sw, sh, 0, 0, outW, outH);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("ENCODE_FAILED");
      onConfirm(blob);
    } catch {
      setError("Could not crop this image. Try a different one.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="crop-title" className="flex w-full max-w-sm flex-col gap-3 rounded-2xl bg-pure-white p-4 shadow-picker sm:max-w-md lg:max-w-lg lg:gap-4 lg:p-6">
        <div className="flex flex-col gap-1">
          <h2 id="crop-title" className="text-lg font-bold">
            {title}
          </h2>
          <p className="text-sm text-gray-text">{description}</p>
        </div>

        <div
          ref={frameRef}
          onPointerDown={(event) => {
            if (!ready) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { px: event.clientX, py: event.clientY, x, y };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start) return;
            setPos({
              x: clamp(start.x + event.clientX - start.px, frame.w - dispW, 0),
              y: clamp(start.y + event.clientY - start.py, frame.h - dispH, 0),
            });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          style={{ aspectRatio: aspect }}
          className="relative w-full touch-none select-none overflow-hidden rounded-lg bg-gray-bg cursor-grab active:cursor-grabbing"
        >
          {src && (
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={onLoad}
              onError={() => setError("Could not read this image. Try a different file.")}
              className="absolute max-w-none"
              style={{ left: x, top: y, width: dispW || undefined, height: dispH || undefined }}
            />
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" onClick={confirm} disabled={!ready || busy || Boolean(error && !ready)}>
            {busy ? "Saving…" : "Save image"}
          </Button>
        </div>
      </div>
    </div>
  );
}
