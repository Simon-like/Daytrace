import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { categoryLabels } from "@/components/blog/post-preview";
import { siteConfig } from "@/lib/site-config";
import type { PublicPost } from "@/server/content/loader";
import { shareImageSize, shareSiteName } from "./metadata";

const palette = {
  tech: "#DBEAFE",
  life: "#FEF3C7",
  reflection: "#FCE7F3",
};
const ink = "#18181B";
const segmenter = new Intl.Segmenter("zh-CN", { granularity: "grapheme" });
let cardFont: Promise<ArrayBuffer> | undefined;

function titleForCard(title: string) {
  const characters = Array.from(segmenter.segment(title.trim().replace(/\s+/gu, " ")), ({ segment }) => segment);
  const limit = 64;
  const visible = characters.length > limit ? [...characters.slice(0, limit - 1), "…"] : characters;
  const estimatedWidth = visible.reduce((width, character) => width + (/^[ -~]$/u.test(character) ? 0.6 : 1), 0);
  const fontSize = estimatedWidth <= 20 ? Math.min(68, Math.floor(930 / estimatedWidth)) : estimatedWidth <= 42 ? 56 : 46;
  return { text: visible.join(""), fontSize };
}

export async function createShareCard(post?: PublicPost) {
  cardFont ??= readFile(join(process.cwd(), "assets/share/Daytrace-Share.woff"))
    .then((buffer) => new Uint8Array(buffer).buffer);

  const { text, fontSize } = titleForCard(post?.title ?? siteConfig.welcome.title);
  const accent = post ? palette[post.category] : palette.tech;
  const category = post ? categoryLabels[post.category] : "站点首页";

  return new ImageResponse(
    <div style={{
      display: "flex", width: "100%", height: "100%", padding: 56,
      background: "#FFFDF7", color: ink, fontFamily: "Daytrace Share",
    }}>
      <div style={{
        display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between",
        border: `3px solid ${ink}`, boxShadow: `7px 7px 0 ${ink}`, borderRadius: 34,
        background: "#FFFFFF", padding: "38px 50px",
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex" }}>
            <span style={{ background: accent, border: `2px solid ${ink}`, borderRadius: 30, padding: "6px 20px", fontSize: 25 }}>
              {category}
            </span>
          </div>
          <div style={{ display: "flex", fontSize, lineHeight: 1.25, wordBreak: "break-word" }}>{text}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 29 }}>
          <span style={{ background: palette.life, border: `2px solid ${ink}`, borderRadius: 7, width: 26, height: 26 }} />
          <span>{shareSiteName}</span>
        </div>
      </div>
    </div>,
    {
      ...shareImageSize,
      fonts: [{ name: "Daytrace Share", data: await cardFont, weight: 400, style: "normal" }],
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    },
  );
}
