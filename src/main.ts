/** UniCollector — Obsidian 插件主入口 */

import { Plugin } from "obsidian";
import { ApiClient } from "./api";
import { UniCollectorSettingTab } from "./settings";
import { SyncService } from "./sync";
import { DEFAULT_SETTINGS, type UniCollectorSettings } from "./types";
import { CollectorView, VIEW_TYPE_COLLECTOR } from "./view";

export default class UniCollectorPlugin extends Plugin {
    settings!: UniCollectorSettings;
    api!: ApiClient;
    syncService!: SyncService;
    private statusBarEl: HTMLElement | null = null;

    async onload(): Promise<void> {
        console.log("UniCollector: Loading plugin");

        // 加载设置
        await this.loadSettings();

        // 初始化 API 客户端和同步服务
        this.api = new ApiClient(this.settings);
        this.syncService = new SyncService(this.app, this.api, this.settings);

        // 注册设置面板
        this.addSettingTab(new UniCollectorSettingTab(this.app, this));

        // 注册侧边栏视图
        this.registerView(
            VIEW_TYPE_COLLECTOR,
            (leaf) => new CollectorView(leaf, this)
        );

        // ── 注册命令 ──

        // 同步命令
        this.addCommand({
            id: "sync-collections",
            name: "同步采集 (Sync)",
            callback: async () => {
                if (!this.isConfigured()) return;
                await this.syncService.sync();
                await this.updateStatusBar();
                await this.refreshView();
            },
        });

        // 打开侧边栏
        this.addCommand({
            id: "open-collector-view",
            name: "打开采集列表",
            callback: () => this.activateView(),
        });

        // 检查服务器状态
        this.addCommand({
            id: "check-server",
            name: "检查服务器状态",
            callback: async () => {
                const result = await this.api.testConnection();
                const { Notice } = await import("obsidian");
                new Notice(result.message, 5000);
            },
        });

        // ── 状态栏 ──
        if (this.settings.showStatusBar) {
            this.statusBarEl = this.addStatusBarItem();
            this.statusBarEl.setText("📥 ...");
            this.statusBarEl.style.cursor = "pointer";
            this.statusBarEl.addEventListener("click", () => {
                this.activateView();
            });
        }

        // ── Ribbon 图标 ──
        this.addRibbonIcon("inbox", "UniCollector", () => {
            this.activateView();
        });

        // 延迟初始化状态栏（等待 layout ready）
        this.app.workspace.onLayoutReady(async () => {
            await this.updateStatusBar();
        });
    }

    onunload(): void {
        console.log("UniCollector: Unloading plugin");
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign(
            {},
            DEFAULT_SETTINGS,
            await this.loadData()
        );
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
        // 更新依赖设置的组件
        this.api?.updateSettings(this.settings);
        this.syncService?.updateSettings(this.settings);
    }

    /** 检查是否已配置 */
    isConfigured(): boolean {
        if (
            !this.settings.serverUrl ||
            !this.settings.apiKey ||
            !this.settings.deviceId
        ) {
            const { Notice } = require("obsidian");
            new Notice(
                "UniCollector: 请先在设置中配置服务器地址、API Key 和 Device ID",
                8000
            );
            return false;
        }
        return true;
    }

    /** 更新状态栏 */
    async updateStatusBar(): Promise<void> {
        if (!this.statusBarEl) return;
        if (!this.settings.showStatusBar) {
            this.statusBarEl.setText("");
            return;
        }

        if (!this.isConfiguredSilent()) {
            this.statusBarEl.setText("📥 未配置");
            return;
        }

        const count = await this.syncService.getReadyCount();
        if (count < 0) {
            this.statusBarEl.setText("📥 离线");
        } else if (count === 0) {
            this.statusBarEl.setText("📥 已同步");
        } else {
            this.statusBarEl.setText(`📥 ${count}`);
        }
    }

    /** 静默检查配置（不弹 Notice） */
    private isConfiguredSilent(): boolean {
        return !!(
            this.settings.serverUrl &&
            this.settings.apiKey &&
            this.settings.deviceId
        );
    }

    /** 激活侧边栏视图 */
    private async activateView(): Promise<void> {
        const { workspace } = this.app;

        let leaf = workspace.getLeavesOfType(VIEW_TYPE_COLLECTOR)[0];
        if (!leaf) {
            const rightLeaf = workspace.getRightLeaf(false);
            if (rightLeaf) {
                leaf = rightLeaf;
                await leaf.setViewState({
                    type: VIEW_TYPE_COLLECTOR,
                    active: true,
                });
            }
        }

        if (leaf) {
            workspace.revealLeaf(leaf);
        }
    }

    /** 刷新侧边栏视图 */
    private async refreshView(): Promise<void> {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_COLLECTOR);
        for (const leaf of leaves) {
            const view = leaf.view;
            if (view instanceof CollectorView) {
                await view.refresh();
            }
        }
    }
}
