"use client";

import { useEffect, useId, useRef, useState } from "react";
import { resizeImage } from "@/lib/storage/resize-image";
import { cn } from "@/lib/cn";
import { ConfirmModal } from "./confirm-modal";
import { ImageCropModal } from "./image-crop-modal";
import { PhotoIcon, TrashIcon } from "./icons";

type Props = {
  name: string;
  initialUrl?: string | null;
  label: string;
  optional?: boolean;
  maxSide?: number;
  shape?: "circle" | "cover";
  crop?: boolean;
  hint?: string;
  /** เรียกเมื่อเลือกหรือลบรูป: changed = ต่างจากรูปตอนเริ่ม (initialUrl) หรือไม่ */
  onChange?: (changed: boolean) => void;
};

const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";
const IMAGE_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-navy bg-pure-white px-3 text-sm font-semibold text-navy transition-colors group-hover:border-primary group-hover:bg-soft-peach group-hover:text-primary";

export function ImageUpload({ name, initialUrl, label, optional = false, maxSide = 512, shape = "circle", crop = false, hint = "Saved when you publish.", onChange }: Props) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const resized = useRef<File | null>(null);
  const [chosenUrl, setChosenUrl] = useState<string | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    return () => {
      if (chosenUrl) URL.revokeObjectURL(chosenUrl);
    };
  }, [chosenUrl]);

  useEffect(() => {
    const form = fileInput.current?.form;
    if (!form) return;
    function restore() {
      setTimeout(() => {
        const file = resized.current;
        if (!file || !fileInput.current) return;
        const transfer = new DataTransfer();
        transfer.items.add(file);
        fileInput.current.files = transfer.files;
      }, 0);
    }
    form.addEventListener("reset", restore);
    return () => form.removeEventListener("reset", restore);
  }, []);

  const shown = chosenUrl ?? (removed ? null : (initialUrl ?? null));

  async function commit(source: Blob) {
    setError(undefined);
    setBusy(true);
    try {
      const blob = await resizeImage(source, maxSide);
      const resizedFile = new File([blob], "image", { type: blob.type });
      const transfer = new DataTransfer();
      transfer.items.add(resizedFile);
      if (fileInput.current) fileInput.current.files = transfer.files;
      resized.current = resizedFile;
      setChosenUrl(URL.createObjectURL(blob));
      setRemoved(false);
      onChange?.(true);
    } catch (err) {
      if (fileInput.current) fileInput.current.value = "";
      resized.current = null;
      setError(
        err instanceof Error && err.message === "FILE_TOO_LARGE"
          ? "This file is too large (20 MB maximum)."
          : "Could not read this image. Try a different file.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      // เปิดตัวเลือกไฟล์แล้วไม่ได้เลือก: บางเบราว์เซอร์ล้างช่องไฟล์ จึงใส่รูปที่เลือกไว้ก่อนหน้ากลับคืน
      if (resized.current) {
        const transfer = new DataTransfer();
        transfer.items.add(resized.current);
        input.files = transfer.files;
      }
      return;
    }
    if (!ACCEPT.split(",").includes(file.type)) {
      input.value = "";
      setError("Use a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      input.value = "";
      setError("This file is too large (20 MB maximum).");
      return;
    }
    if (crop) {
      input.value = "";
      setError(undefined);
      setPending(file);
      return;
    }
    await commit(file);
  }

  function handleRemove() {
    if (fileInput.current) fileInput.current.value = "";
    resized.current = null;
    setChosenUrl(null);
    setRemoved(true);
    setError(undefined);
    // ลบรูปที่เพิ่งเลือกโดยไม่มีรูปเดิม = กลับไปเหมือนตอนเริ่ม
    onChange?.(Boolean(initialUrl));
  }

  function discardChosen() {
    if (fileInput.current) fileInput.current.value = "";
    resized.current = null;
    setChosenUrl(null);
    setError(undefined);
    onChange?.(false);
  }

  function requestRemove() {
    if (chosenUrl) discardChosen();
    else if (initialUrl) setConfirmRemove(true);
    else handleRemove();
  }

  const cover = shape === "cover";
  const removeModal = confirmRemove && (
    <ConfirmModal
      title={cover ? "Remove this image?" : "Remove your photo?"}
      description={cover
        ? "The cover image will be removed when you save. You can choose another one before then."
        : "Your photo will be removed when you save changes. You can choose another one before then."}
      confirmLabel={cover ? "Remove image" : "Remove photo"}
      cancelLabel={cover ? "Keep image" : "Keep photo"}
      onCancel={() => setConfirmRemove(false)}
      onConfirm={() => {
        setConfirmRemove(false);
        handleRemove();
      }}
    />
  );

  const errorText = error && (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  );

  const input = (
    <input
      ref={fileInput}
      id={inputId}
      type="file"
      name={`${name}_file`}
      accept={ACCEPT}
      onChange={handleChange}
      disabled={busy}
      className="sr-only"
    />
  );

  const cropModal = pending && (
    <ImageCropModal
      file={pending}
      {...(shape === "circle"
        ? {
            aspect: 1,
            round: true,
            outputWidth: maxSide,
            title: "Choose your profile photo",
            description: "Drag the picture, or use the arrow keys, to place yourself inside the circle.",
          }
        : {})}
      onCancel={() => setPending(null)}
      onConfirm={(blob) => {
        setPending(null);
        void commit(blob);
      }}
    />
  );

  if (shape === "cover") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">
          {label}
          {optional && <span className="ml-1 font-normal text-gray-text">(optional)</span>}
        </p>
        <div className="relative w-full max-w-sm">
        <label
          className={cn(
            "group relative block aspect-video w-full overflow-hidden rounded-xl border border-dashed border-gray-text/50 bg-gray-bg transition-colors focus-within:ring-2 focus-within:ring-primary/30",
            shown ? "border-solid" : "hover:border-gray-text",
            busy ? "cursor-wait opacity-60" : "cursor-pointer",
          )}
        >
          {shown ? (
            <>
              <img src={shown} alt="" className="size-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center bg-navy/60 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <span className={IMAGE_BUTTON}>
                  <PhotoIcon className="size-4" />
                  {busy ? "Resizing…" : "Change image"}
                </span>
              </span>
            </>
          ) : (
            <span className="flex size-full items-center justify-center">
              <span className={IMAGE_BUTTON}>
                <PhotoIcon className="size-4" />
                {busy ? "Resizing…" : "Choose image"}
              </span>
            </span>
          )}
          {input}
        </label>
        {shown && (
          <button
            type="button"
            aria-label="Remove image"
            title="Remove image"
            onClick={requestRemove}
            disabled={busy}
            className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-pure-white text-navy shadow-picker transition-colors hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            <TrashIcon className="size-5" />
          </button>
        )}
        </div>
        <p className="text-xs text-gray-text">JPEG, PNG or WebP, up to 20 MB. {hint}</p>
        {errorText}
        {cropModal}
        {removeModal}
        <input type="hidden" name={`${name}_remove`} value={removed ? "1" : "0"} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-4">
        {/* วงกลมกดเลือกรูปได้เหมือนปุ่มข้าง ๆ และมีถังขยะที่มุมขวาบนแบบเดียวกับรูปปก */}
        <div className="relative size-28 shrink-0">
          <label
            className={cn(
              "group relative flex size-full items-center justify-center overflow-hidden rounded-full border bg-gray-bg transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
              shown ? "border-border" : "border-dashed border-gray-text/50 hover:border-gray-text",
              busy ? "cursor-wait opacity-60" : "cursor-pointer",
            )}
          >
            {shown ? (
              <>
                <img src={shown} alt="" className="size-full object-cover" />
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-navy/60 text-xs font-semibold text-pure-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  <PhotoIcon className="size-5" />
                  Change
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-1 text-xs font-semibold text-navy">
                <PhotoIcon className="size-5" />
                Add photo
              </span>
            )}
            <span className="sr-only">{shown ? "Change profile photo" : "Choose a profile photo"}</span>
            {input}
          </label>
          {shown && (
            <button
              type="button"
              aria-label="Remove image"
              title="Remove image"
              onClick={requestRemove}
              disabled={busy}
              className="absolute -right-1 -top-1 flex size-11 items-center justify-center rounded-full bg-pure-white text-navy shadow-picker transition-colors hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              <TrashIcon className="size-5" />
            </button>
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <label
            htmlFor={inputId}
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg border border-navy bg-pure-white px-4 text-sm font-semibold text-navy hover:bg-gray-bg",
              busy ? "cursor-wait opacity-60" : "cursor-pointer",
            )}
          >
            {busy ? "Resizing…" : shown ? "Change image" : "Choose image"}
          </label>
          <p className="text-xs text-gray-text">JPEG, PNG or WebP, up to 20 MB. {hint}</p>
        </div>
      </div>
      {errorText}
      {cropModal}
      {removeModal}
      <input type="hidden" name={`${name}_remove`} value={removed ? "1" : "0"} />
    </div>
  );
}
