"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type LightboxImage = {
  src: string;
  alt: string;
};

async function copyCodeText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below when Clipboard API permission is restricted.
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ArticleEnhancer({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastImageTriggerRef = useRef<HTMLImageElement | null>(null);
  const [lightboxImage, setLightboxImage] = useState<LightboxImage | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const images = Array.from(container.querySelectorAll("img"));
    for (const img of images) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("data-lightbox-ready", "true");
      img.setAttribute("aria-label", img.alt ? `放大查看图片：${img.alt}` : "放大查看图片");
    }

    const timers = new WeakMap<HTMLButtonElement, number>();

    async function handleCopy(button: HTMLButtonElement) {
      const codeBlock = button.closest("[data-code-block]");
      const codeEl = codeBlock?.querySelector("pre code") ?? codeBlock?.querySelector("pre");
      const text = codeEl?.textContent ?? "";
      const lang = codeBlock?.getAttribute("data-lang") ?? "code";

      const prevTimer = timers.get(button);
      if (prevTimer) window.clearTimeout(prevTimer);

      const ok = await copyCodeText(text);
      button.textContent = ok ? "已复制" : "复制失败";
      button.setAttribute("aria-label", ok ? `已复制 ${lang} 代码` : `复制 ${lang} 代码失败`);

      const timer = window.setTimeout(() => {
        button.textContent = "复制代码";
        button.setAttribute("aria-label", `复制 ${lang} 代码`);
      }, 1800);
      timers.set(button, timer);
    }

    function openLightbox(img: HTMLImageElement) {
      lastImageTriggerRef.current = img;
      setLightboxImage({
        src: img.currentSrc || img.src,
        alt: img.alt || "",
      });
    }

    function handleClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const copyButton = target.closest<HTMLButtonElement>("[data-copy-code]");
      if (copyButton && container?.contains(copyButton)) {
        void handleCopy(copyButton);
        return;
      }

      if (target instanceof HTMLImageElement && container?.contains(target)) {
        openLightbox(target);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (!(target instanceof HTMLImageElement) || !container?.contains(target)) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(target);
      }
    }

    container.addEventListener("click", handleClick);
    container.addEventListener("keydown", handleKeyDown);
    return () => {
      container.removeEventListener("click", handleClick);
      container.removeEventListener("keydown", handleKeyDown);
    };
  }, [html]);

  return (
    <>
      <div
        ref={containerRef}
        className="article-prose"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => {
          if (!open) setLightboxImage(null);
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          className="max-w-4xl p-4 sm:p-6"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            lastImageTriggerRef.current?.focus();
          }}
        >
          <DialogTitle className="text-base">{lightboxImage?.alt || "图片预览"}</DialogTitle>
          {lightboxImage && (
            <div className="mt-3 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- Markdown images use arbitrary local or external URLs without fixed dimensions. */}
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                className="max-h-[75dvh] w-auto max-w-full rounded-xl border border-ink/15 object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
