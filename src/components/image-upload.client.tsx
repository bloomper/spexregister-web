"use client";

import { useTranslations } from "next-intl";
import React, { use, useCallback, useEffect, useState, useTransition } from "react";
import { io } from "next/cache";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { type FileRejection, useDropzone } from "react-dropzone";
import { getProxiedImageUrl } from "@/utils/utils";
import Image from "next/image";

/** Images browsers other than Safari cannot show; the server stores them as PNG or JPEG. */
const NOT_SHOWN = /\.(tiff?|heic|heif)$/i;

function shownByBrowsers(file: File): boolean {
  return !["image/tiff", "image/heic", "image/heif"].includes(file.type) && !NOT_SHOWN.test(file.name);
}

interface ImageUploadProps {
  initialImageUrl?: string | null;
  onUpload?: (formData: FormData) => Promise<unknown>;
  onDelete?: () => Promise<unknown>;
  onFileSelect?: (file: File | null) => void;
  onFileDelete?: () => void;
}

/**
 * Picks, previews, uploads and removes an image. With `onUpload` the image is sent at once; otherwise it goes to
 * `onFileSelect` for the form to send when it is saved, as when creating a record.
 */
export function ImageUpload({ initialImageUrl, onUpload, onDelete, onFileSelect, onFileDelete }: ImageUploadProps) {
  use(io());
  const t = useTranslations();
  const [isPending, startTransition] = useTransition();
  const [preview, setPreview] = useState<string | null>(() => {
    return getProxiedImageUrl(initialImageUrl, Date.now().toString());
  });
  // A TIFF or HEIC picked here cannot be previewed in most browsers: its name is shown instead
  const [pickedName, setPickedName] = useState<string | null>(null);

  useEffect(() => {
    if (!preview?.startsWith("blob:")) {
      return;
    }
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const onDrop = useCallback(
    async (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0) {
        const rejection = fileRejections[0];
        if (rejection.errors[0]?.code === "file-too-large") {
          toast.error(t("Common.fileTooLarge"));
        } else {
          toast.error(t("Common.errorOccurred"));
        }
        return;
      }

      const file = acceptedFiles[0];
      if (!file) {
        return;
      }

      if (shownByBrowsers(file)) {
        setPickedName(null);
        setPreview(URL.createObjectURL(file));
      } else {
        setPreview(null);
        setPickedName(file.name);
      }

      if (onUpload) {
        const formData = new FormData();
        formData.append("file", file);

        startTransition(async () => {
          try {
            await onUpload(formData);
            toast.success(t("Common.uploadSuccess"));
          } catch (error) {
            void error;
            toast.error(t("Common.errorOccurred"));
          }
        });
      } else {
        onFileSelect?.(file);
      }
    },
    [onUpload, onFileSelect, t]
  );

  const removeImage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      startTransition(async () => {
        try {
          await onDelete();
          setPreview(null);
          setPickedName(null);
          toast.success(t("Common.deleteSuccess"));
        } catch (error) {
          void error;
          toast.error(t("Common.errorOccurred"));
        }
      });
    } else {
      setPreview(null);
      setPickedName(null);
      onFileSelect?.(null);
      onFileDelete?.();
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "image/gif": [".gif"],
      "image/tiff": [".tif", ".tiff"],
      "image/heic": [".heic"],
      "image/heif": [".heif"],
      "image/svg+xml": [".svg"],
    },
    maxSize: 15 * 1024 * 1024,
    multiple: false,
    disabled: isPending,
  });

  return (
    <div className="space-y-2">
      <div
        {...getRootProps()}
        className={`relative flex min-h-37.5 flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 transition-colors ${
          isDragActive ? "border-primary bg-primary/5" : "hover:bg-muted/50"
        } ${isPending ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        <input {...getInputProps()} />
        {preview || pickedName ? (
          <div
            className="relative flex aspect-video w-full items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {preview ? (
              <Image
                src={preview}
                alt="Preview"
                fill
                unoptimized
                className="rounded object-contain"
              />
            ) : (
              <p className="text-muted-foreground flex items-center gap-2 text-sm break-all">
                <ImagePlus className="h-5 w-5 shrink-0" />
                {pickedName}
              </p>
            )}
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6"
              onClick={removeImage}
              disabled={isPending}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-2 text-center">
            <div className="bg-primary/10 rounded-full p-3">
              {isPending ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="text-link h-6 w-6" />}
            </div>
            <div className="text-sm">
              <span className="text-link font-semibold">{t("Common.clickToUpload")}</span>
              <p className="text-muted-foreground">{t("Common.dragAndDrop")}</p>
            </div>
            <p className="text-muted-foreground/70 text-xs">{t("Common.imageUploadHint")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
