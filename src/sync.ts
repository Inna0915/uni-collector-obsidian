/** 同步服务 — 从 Server 拉取 ready 数据并写入 vault */

import { App, Notice, TFolder, normalizePath } from "obsidian";
import { ApiClient } from "./api";
import { generateFileName, generateMarkdown } from "./markdown";
import type { CollectionBrief, UniCollectorSettings } from "./types";

export class SyncService {
    private app: App;
    private api: ApiClient;
    private settings: UniCollectorSettings;

    constructor(app: App, api: ApiClient, settings: UniCollectorSettings) {
        this.app = app;
        this.api = api;
        this.settings = settings;
    }

    updateSettings(settings: UniCollectorSettings): void {
        this.settings = settings;
    }

    /** 执行一次同步 */
    async sync(): Promise<{ synced: number; errors: number }> {
        // 1. 确保目标文件夹存在
        await this.ensureFolder(this.settings.targetFolder);

        // 2. 拉取所有 ready 数据
        const items = await this.api.fetchAllReady();

        if (items.length === 0) {
            new Notice("UniCollector: 没有待同步的采集");
            return { synced: 0, errors: 0 };
        }

        new Notice(`UniCollector: 开始同步 ${items.length} 条采集...`);

        let synced = 0;
        let errors = 0;

        for (const item of items) {
            try {
                await this.syncOne(item);
                synced++;
            } catch (error) {
                errors++;
                console.error(
                    `UniCollector: Failed to sync ${item.id}:`,
                    error
                );
            }
        }

        const msg =
            errors > 0
                ? `UniCollector: 同步完成 ✅${synced} ❌${errors}`
                : `UniCollector: 同步完成 ✅${synced} 条`;
        new Notice(msg, 5000);

        return { synced, errors };
    }

    /** 同步单条采集 */
    private async syncOne(item: CollectionBrief): Promise<void> {
        // 生成文件名（避免重复）
        const fileName = generateFileName(
            this.settings.fileNameTemplate,
            item
        );
        const filePath = normalizePath(
            `${this.settings.targetFolder}/${fileName}`
        );

        // 检查文件是否已存在 (通过 frontmatter collector_id 去重)
        const existingFile = this.app.vault.getAbstractFileByPath(filePath);
        if (existingFile) {
            // 文件已存在，跳过写入，直接标记 synced
            if (this.settings.autoMarkSynced) {
                await this.api.updateCollection(item.id, {
                    status: "synced",
                });
            }
            return;
        }

        // 获取详情（含 raw_text 等大字段）
        let detail;
        try {
            detail = await this.api.getCollection(item.id);
        } catch {
            // 详情获取失败，使用概要数据生成
            detail = item;
        }

        // 生成 Markdown
        const content = generateMarkdown(detail);

        // 写入文件
        await this.app.vault.create(filePath, content);

        // 回调服务端标记 synced
        if (this.settings.autoMarkSynced) {
            try {
                await this.api.updateCollection(item.id, {
                    status: "synced",
                });
            } catch (error) {
                console.warn(
                    `UniCollector: Failed to mark synced for ${item.id}:`,
                    error
                );
            }
        }
    }

    /** 确保文件夹存在 */
    private async ensureFolder(folderPath: string): Promise<void> {
        const normalized = normalizePath(folderPath);
        const existing = this.app.vault.getAbstractFileByPath(normalized);
        if (!existing) {
            await this.app.vault.createFolder(normalized);
        } else if (!(existing instanceof TFolder)) {
            throw new Error(`${normalized} 已存在但不是文件夹`);
        }
    }

    /** 获取待同步数量（用于状态栏） */
    async getReadyCount(): Promise<number> {
        try {
            const resp = await this.api.listCollections({
                status: "ready",
                page: 1,
                size: 1,
            });
            return resp.total;
        } catch {
            return -1; // 表示获取失败
        }
    }
}
