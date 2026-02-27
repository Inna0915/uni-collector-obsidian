/** UniCollector 设置面板 */

import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type UniCollectorPlugin from "./main";

export class UniCollectorSettingTab extends PluginSettingTab {
    plugin: UniCollectorPlugin;

    constructor(app: App, plugin: UniCollectorPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "UniCollector 设置" });

        // ── 服务器连接 ──
        containerEl.createEl("h3", { text: "🔗 服务器连接" });

        new Setting(containerEl)
            .setName("服务端地址")
            .setDesc("UniCollector Server 的完整 URL（如 https://your-server.com）")
            .addText((text) =>
                text
                    .setPlaceholder("https://your-server.com")
                    .setValue(this.plugin.settings.serverUrl)
                    .onChange(async (value) => {
                        this.plugin.settings.serverUrl = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("API Key")
            .setDesc("设备注册后获得的 API Key（uc_ 开头）")
            .addText((text) =>
                text
                    .setPlaceholder("uc_xxxxxxxxxx")
                    .setValue(this.plugin.settings.apiKey)
                    .onChange(async (value) => {
                        this.plugin.settings.apiKey = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Device ID")
            .setDesc("设备注册时使用的 UUID")
            .addText((text) =>
                text
                    .setPlaceholder("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx")
                    .setValue(this.plugin.settings.deviceId)
                    .onChange(async (value) => {
                        this.plugin.settings.deviceId = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("测试连接")
            .setDesc("验证服务器连接是否正常")
            .addButton((button) =>
                button.setButtonText("测试").onClick(async () => {
                    button.setButtonText("测试中...");
                    button.setDisabled(true);
                    const result = await this.plugin.api.testConnection();
                    new Notice(result.message, result.success ? 5000 : 8000);
                    button.setButtonText("测试");
                    button.setDisabled(false);
                })
            );

        // ── 同步设置 ──
        containerEl.createEl("h3", { text: "📂 同步设置" });

        new Setting(containerEl)
            .setName("目标文件夹")
            .setDesc("采集数据同步后存放的 vault 目录")
            .addText((text) =>
                text
                    .setPlaceholder("UniCollector")
                    .setValue(this.plugin.settings.targetFolder)
                    .onChange(async (value) => {
                        this.plugin.settings.targetFolder = value.trim() || "UniCollector";
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("文件名模板")
            .setDesc(
                "生成 Markdown 文件名模板。可用变量: {{platform}}, {{title}}, {{id}}, {{date}}"
            )
            .addText((text) =>
                text
                    .setPlaceholder("{{platform}}-{{title}}")
                    .setValue(this.plugin.settings.fileNameTemplate)
                    .onChange(async (value) => {
                        this.plugin.settings.fileNameTemplate =
                            value.trim() || "{{platform}}-{{title}}";
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("同步后自动标记")
            .setDesc("同步完成后自动将服务端状态更新为 synced")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.autoMarkSynced)
                    .onChange(async (value) => {
                        this.plugin.settings.autoMarkSynced = value;
                        await this.plugin.saveSettings();
                    })
            );

        // ── 界面 ──
        containerEl.createEl("h3", { text: "🎨 界面" });

        new Setting(containerEl)
            .setName("状态栏显示")
            .setDesc("在状态栏显示待同步采集数量")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.showStatusBar)
                    .onChange(async (value) => {
                        this.plugin.settings.showStatusBar = value;
                        await this.plugin.saveSettings();
                        this.plugin.updateStatusBar();
                    })
            );
    }
}
