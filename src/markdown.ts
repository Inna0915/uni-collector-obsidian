/** Markdown 文件生成器 — 将采集数据转为带 frontmatter 的 Markdown */

import type { CollectionBrief, CollectionDetail } from "./types";
import { PLATFORM_DISPLAY } from "./types";

/** 安全化文件名：移除非法字符 */
export function sanitizeFileName(name: string): string {
    return name
        .replace(/[\\/:*?"<>|]/g, "")  // Windows 非法字符
        .replace(/\s+/g, " ")           // 多空格合一
        .trim()
        .slice(0, 100);                  // 限制长度
}

/** 根据模板生成文件名 */
export function generateFileName(
    template: string,
    item: CollectionBrief
): string {
    const date = new Date(item.created_at);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    let name = template
        .replace(/\{\{platform\}\}/g, item.platform)
        .replace(/\{\{title\}\}/g, item.title || "untitled")
        .replace(/\{\{id\}\}/g, item.id.slice(0, 8))
        .replace(/\{\{date\}\}/g, dateStr);

    name = sanitizeFileName(name);
    if (!name) name = item.id.slice(0, 8);

    return name + ".md";
}

/** 格式化日期 */
function formatDate(isoStr: string): string {
    const d = new Date(isoStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** 将采集数据转为完整的 Markdown 内容 */
export function generateMarkdown(
    item: CollectionBrief | CollectionDetail
): string {
    const platformDisplay =
        PLATFORM_DISPLAY[item.platform] || item.platform;

    // ── Frontmatter ──
    const frontmatter: Record<string, unknown> = {
        title: item.title || "",
        url: item.url || "",
        platform: item.platform,
        author: item.author || "",
        description: item.description || "",
        cover: item.cover_url || "",
        capture_date: item.created_at,
        tags: ["collection", item.platform, ...item.tags],
        status: "unread",
        type: "collection",
        source_type: item.source_type,
        collector_id: item.id,
    };

    // 可选字段
    if (item.category) frontmatter.category = item.category;

    const fm = Object.entries(frontmatter)
        .map(([key, value]) => {
            if (Array.isArray(value)) {
                // 去重
                const unique = [...new Set(value.filter(Boolean))];
                if (unique.length === 0) return `${key}: []`;
                return `${key}:\n${unique.map((v) => `  - ${v}`).join("\n")}`;
            }
            if (typeof value === "string" && (value.includes(":") || value.includes('"') || value.includes("'"))) {
                return `${key}: "${value.replace(/"/g, '\\"')}"`;
            }
            return `${key}: ${value}`;
        })
        .join("\n");

    // ── 正文 ──
    const lines: string[] = [];
    lines.push("---");
    lines.push(fm);
    lines.push("---");
    lines.push("");
    lines.push(`# ${item.title || "未命名采集"}`);
    lines.push("");

    // 采集信息 callout
    lines.push("> [!info] 采集信息");
    lines.push(`> - **来源:** ${platformDisplay}`);
    if (item.author) lines.push(`> - **作者:** ${item.author}`);
    lines.push(`> - **采集时间:** ${formatDate(item.created_at)}`);
    if (item.url) lines.push(`> - **原始链接:** [查看原文](${item.url})`);
    lines.push("");

    // 封面
    if (item.cover_url) {
        lines.push("## 封面");
        lines.push(`![cover](${item.cover_url})`);
        lines.push("");
    }

    // 摘要
    if (item.description) {
        lines.push("## 摘要");
        lines.push(item.description);
        lines.push("");
    }

    // 原始文本（文本采集模式）
    const detail = item as CollectionDetail;
    if (detail.raw_text) {
        lines.push("## 原始内容");
        lines.push(detail.raw_text);
        lines.push("");
    }

    // 用户备注
    if (item.user_note) {
        lines.push("## 采集备注");
        lines.push(item.user_note);
        lines.push("");
    }

    // 笔记区域
    lines.push("## 我的笔记");
    lines.push("");
    lines.push("");

    return lines.join("\n");
}
