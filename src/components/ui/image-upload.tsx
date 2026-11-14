"use client";

import { useEffect, useRef, useState } from "react";
import { resizeImage } from "@/lib/storage/resize-image";
import { cn } from "@/lib/cn";
import { Button } from "./button";

type Props = {
  name: string;
  initialUrl?: string | null;
  label: string;
  maxSide?: number;
  shape?: "circle" | "cover";
};

const PREVIEW = {
  circle: "size-24 rounded-full",
  cover: "aspect-video w-40 rounded-lg sm:w-56",
} as const;

export function ImageUpload({ name, initialUrl, label, maxSide = 512, shape = "circle" }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const resized = useRef<File | null>(null); // the resized image, kept so it survives a form reset
  const [chosenUrl, setChosenUrl] = useState<string | null>(null); // object URL of the newly chosen image
  const [removed, setRemoved] = useState(false);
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

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setError(undefined);
    setBusy(true);
    try {
      const blob = await resizeImage(file, maxSide);
      const resizedFile = new File([blob], "image", { type: blob.type });
      const transfer = new DataTransfer();
      transfer.items.add(resizedFile);
      input.files = transfer.files;
      resized.current = resizedFile;
      setChosenUrl(URL.createObjectURL(blob));
      setRemoved(false);
    } catch (err) {
      input.value = "";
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

  function handleRemove() {
    if (fileInput.current) fileInput.current.value = "";
    resized.current = null;
    setChosenUrl(null);
    setRemoved(true);
    setError(undefined);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden border border-border bg-gray-bg text-xs text-gray-text",
            PREVIEW[shape],
          )}
        >
          {shown ? (
            <img src={shown} alt="" className="size-full object-cover" />
          ) : (
            "No image"
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <label
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg border border-navy bg-pure-white px-4 text-sm font-semibold text-navy hover:bg-gray-bg",
              busy ? "cursor-wait opacity-60" : "cursor-pointer",
            )}
          >
            {busy ? "Resizing..." : shown ? "Change image" : "Choose image"}
            <input
              ref={fileInput}
              type="file"
              name={`${name}_file`}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleChange}
              disabled={busy}
              className="sr-only"
            />
          </label>
          {shown && (
            <Button type="button" variant="ghost" size="sm" onClick={handleRemove} disabled={busy}>
              Remove image
            </Button>
          )}
          <p className="text-xs text-gray-text">JPEG, PNG or WebP. Saved when you save the form.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <input type="hidden" name={`${name}_remove`} value={removed ? "1" : "0"} />
    </div>
  );
}
