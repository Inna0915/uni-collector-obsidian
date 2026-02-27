/** UniCollector 侧边栏视图 — 显示采集列表 */

import { ItemView, WorkspaceLeaf, setIcon } from "obsidian";
import type UniCollectorPlugin from "./main";
import type { CollectionBrief } from "./types";
import { PLATFORM_DISPLAY } from "./types";

export const VIEW_TYPE_COLLECTOR = "uni-collector-view";

export class CollectorView extends ItemView {
    plugin: UniCollectorPlugin;
    private items: CollectionBrief[] = [];
    private loading = false;

    constructor(leaf: WorkspaceLeaf, plugin: UniCollectorPlugin) {
        super(leaf);
        this.plugin = plugin;
    }

    getViewType(): string {
        return VIEW_TYPE_COLLECTOR;
    }

    getDisplayText(): string {
        return "UniCollector";
    }

    getIcon(): string {
        return "inbox";
    }

    async onOpen(): Promise<void> {
        await this.refresh();
    }

    async onClose(): Promise<void> {
        // cleanup
    }

    async refresh(): Promise<void> {
        if (this.loading) return;
        this.loading = true;

        const container = this.containerEl.children[1];
        container.empty();

        // 标题栏
        const header = container.createDiv({ cls: "uc-view-header" });
        header.createEl("h4", { text: "📥 采集列表" });

        const actions = header.createDiv({ cls: "uc-view-actions" });

        // 刷新按钮
        const refreshBtn = actions.createEl("button", {
            cls: "uc-btn-icon",
            attr: { "aria-label": "刷新" },
        });
        setIcon(refreshBtn, "refresh-cw");
        refreshBtn.addEventListener("click", () => this.refresh());

        // 同步按钮
        const syncBtn = actions.createEl("button", {
            cls: "uc-btn-icon",
            attr: { "aria-label": "同步所有" },
        });
        setIcon(syncBtn, "download");
        syncBtn.addEventListener("click", async () => {
            await this.plugin.syncService.sync();
            await this.refresh();
        });

        // 加载数据
        try {
            const resp = await this.plugin.api.listCollections({
                size: 50,
            });
            this.items = resp.items;
        } catch (error) {
            container.createEl("p", {
                text: `加载失败: ${error instanceof Error ? error.message : "未知错误"}`,
                cls: "uc-error",
            });
            this.loading = false;
            return;
        }

        if (this.items.length === 0) {
            container.createEl("p", {
                text: "暂无采集数据",
                cls: "uc-empty",
            });
            this.loading = false;
            return;
        }

        // 按状态分组
        const groups: Record<string, CollectionBrief[]> = {
            ready: [],
            pending: [],
            synced: [],
            archived: [],
        };
        for (const item of this.items) {
            const group = groups[item.status] || groups.synced;
            group.push(item);
        }

        // 渲染各组
        const groupLabels: Record<string, string> = {
            ready: "📌 待同步",
            pending: "⏳ 处理中",
            synced: "✅ 已同步",
            archived: "📦 已归档",
        };

        for (const [status, label] of Object.entries(groupLabels)) {
            const items = groups[status];
            if (!items || items.length === 0) continue;

            const section = container.createDiv({ cls: "uc-group" });
            section.createEl("h5", {
                text: `${label} (${items.length})`,
                cls: "uc-group-title",
            });

            for (const item of items) {
                this.renderItem(section, item);
            }
        }

        this.loading = false;
    }

    private renderItem(parent: HTMLElement, item: CollectionBrief): void {
        const el = parent.createDiv({ cls: "uc-item" });

        // 平台标签 + 标题
        const titleRow = el.createDiv({ cls: "uc-item-title" });
        titleRow.createEl("span", {
            text: PLATFORM_DISPLAY[item.platform] || item.platform,
            cls: `uc-platform uc-platform-${item.platform}`,
        });
        titleRow.createEl("span", {
            text: item.title || item.url || item.id.slice(0, 8),
            cls: "uc-title-text",
        });

        // 描述
        if (item.description) {
            el.createEl("p", {
                text:
                    item.description.length > 80
                        ? item.description.slice(0, 80) + "..."
                        : item.description,
                cls: "uc-item-desc",
            });
        }

        // 元信息行
        const meta = el.createDiv({ cls: "uc-item-meta" });
        if (item.author) {
            meta.createEl("span", { text: `👤 ${item.author}` });
        }
        const date = new Date(item.created_at);
        meta.createEl("span", {
            text: `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
        });

        // 点击跳转原始链接
        if (item.url) {
            el.style.cursor = "pointer";
            el.addEventListener("click", () => {
                window.open(item.url!, "_blank");
            });
        }
    }
}
