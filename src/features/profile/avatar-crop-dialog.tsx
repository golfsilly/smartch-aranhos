"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Crop, RotateCcw, ZoomIn } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { avatarSize } from "./profile-data";

const centeredCrop = { x: 0, y: 0, zoom: 1 };
const arrowOffsets: Record<string, readonly [number, number] | undefined> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

function clampPosition(value: number) {
  return Math.max(-1, Math.min(1, value));
}

function cropBounds(image: HTMLImageElement, zoom: number) {
  const size = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
  return { size, excessX: image.naturalWidth - size, excessY: image.naturalHeight - size };
}

function paintCrop(canvas: HTMLCanvasElement, image: HTMLImageElement, crop: typeof centeredCrop) {
  const context = canvas.getContext("2d");
  if (!context) return false;
  const { size, excessX, excessY } = cropBounds(image, crop.zoom);
  context.clearRect(0, 0, avatarSize, avatarSize);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, excessX * (crop.x + 1) / 2, excessY * (crop.y + 1) / 2, size, size, 0, 0, avatarSize, avatarSize);
  return true;
}

export function AvatarCropDialog({ image, returnFocus, onClose, onAccept }: {
  image: HTMLImageElement;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onAccept: (blob: Blob) => void;
}) {
  const [open, setOpen] = useState(true);
  const [crop, setCrop] = useState(centeredCrop);
  const [encoding, setEncoding] = useState(false);
  const [error, setError] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const instructions = useId();
  const attachPreview = useCallback((canvas: HTMLCanvasElement | null) => {
    preview.current = canvas;
    if (canvas) paintCrop(canvas, image, centeredCrop);
  }, [image]);

  useEffect(() => {
    if (preview.current) paintCrop(preview.current, image, crop);
  }, [image, crop]);

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    const previous = drag.current;
    if (!previous || previous.id !== event.pointerId) return;
    const width = event.currentTarget.getBoundingClientRect().width;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setCrop((current) => {
      const { size, excessX, excessY } = cropBounds(image, current.zoom);
      return {
        ...current,
        x: excessX ? clampPosition(current.x - 2 * dx * size / width / excessX) : current.x,
        y: excessY ? clampPosition(current.y - 2 * dy * size / width / excessY) : current.y,
      };
    });
  }

  function moveWithKeys(event: KeyboardEvent<HTMLCanvasElement>) {
    const offset = arrowOffsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.2 : 0.06;
    setCrop((current) => ({
      ...current,
      x: clampPosition(current.x + offset[0] * step),
      y: clampPosition(current.y + offset[1] * step),
    }));
  }

  function acceptCrop() {
    const canvas = preview.current;
    if (!canvas || !paintCrop(canvas, image, crop)) {
      setError(true);
      return;
    }
    setEncoding(true);
    setError(false);
    canvas.toBlob((blob) => {
      setEncoding(false);
      if (!blob) {
        setError(true);
        return;
      }
      onAccept(blob);
      setOpen(false);
    }, "image/webp", 0.84);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!encoding) setOpen(next); }} onOpenChangeComplete={(next) => { if (!next) onClose(); }}>
      <DialogContent finalFocus={returnFocus} showCloseButton={false} overlayClassName="bg-violet-950/40" className="max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-md motion-reduce:animate-none">
        <DialogHeader className="border-b border-primary/10 bg-linear-to-r from-muted to-card p-4 sm:px-5">
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold"><Crop aria-hidden="true" className="size-5 text-primary" /> ครอบรูปโปรไฟล์</DialogTitle>
          <DialogDescription id={instructions}>ลากรูปหรือกดปุ่มลูกศรเพื่อจัดตำแหน่ง แล้วปรับซูมได้ตามต้องการ</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 p-4 sm:px-5">
          <div className="grid place-items-center rounded-2xl border border-primary/10 bg-muted/45 p-3 sm:p-4">
            <canvas
              ref={attachPreview}
              width={avatarSize}
              height={avatarSize}
              tabIndex={0}
              aria-label="พื้นที่ครอบรูป"
              aria-describedby={instructions}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={moveWithKeys}
              className="aspect-square w-full max-w-[min(15rem,38dvh)] touch-none cursor-grab rounded-full bg-card shadow-md outline-none ring-2 ring-primary/25 focus-visible:ring-ring active:cursor-grabbing"
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <label className="flex min-w-36 flex-1 items-center gap-2 text-sm font-medium">
              <ZoomIn aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span>ซูม</span>
              <input type="range" min="1" max="3" step="0.05" value={crop.zoom} aria-valuetext={`${Math.round(crop.zoom * 100)} เปอร์เซ็นต์`} onChange={(event) => setCrop({ ...crop, zoom: event.target.valueAsNumber })} className="min-w-0 flex-1 accent-primary" />
            </label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setCrop(centeredCrop)}><RotateCcw aria-hidden="true" /> คืนตำแหน่ง</Button>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">ครอบรูปไม่สำเร็จ กรุณาลองอีกครั้ง</p>}
        </div>
        <DialogFooter className="m-0 flex-row flex-wrap items-center justify-end gap-2 border-primary/10 bg-card px-4 py-3 sm:px-5">
          <DialogClose render={<Button type="button" variant="outline" className="h-9" disabled={encoding} />}>ยกเลิก</DialogClose>
          <Button type="button" onClick={acceptCrop} disabled={encoding} className="h-9">{encoding ? "กำลังเตรียมรูป…" : "ใช้รูปนี้"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
