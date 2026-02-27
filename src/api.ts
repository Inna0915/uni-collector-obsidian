/** UniCollector API 客户端 */

import { requestUrl, RequestUrlParam } from "obsidian";
import type {
    CollectionBrief,
    CollectionDetail,
    CollectionListResponse,
    HealthResponse,
    UniCollectorSettings,
} from "./types";

export class ApiClient {
    private settings: UniCollectorSettings;

    constructor(settings: UniCollectorSettings) {
        this.settings = settings;
    }

    updateSettings(settings: UniCollectorSettings): void {
        this.settings = settings;
    }

    private get baseUrl(): string {
        return this.settings.serverUrl.replace(/\/+$/, "");
    }

    private get headers(): Record<string, string> {
        return {
            "Content-Type": "application/json",
            "X-API-Key": this.settings.apiKey,
            "X-Device-ID": this.settings.deviceId,
        };
    }

    private async request<T>(
        method: string,
        path: string,
        body?: unknown
    ): Promise<T> {
        const params: RequestUrlParam = {
            url: `${this.baseUrl}${path}`,
            method,
            headers: this.headers,
        };

        if (body) {
            params.body = JSON.stringify(body);
        }

        const response = await requestUrl(params);

        if (response.status >= 400) {
            const errorBody = response.json?.detail || response.text;
            throw new Error(
                `API Error ${response.status}: ${errorBody}`
            );
        }

        return response.json as T;
    }

    /** 健康检查 */
    async health(): Promise<HealthResponse> {
        const params: RequestUrlParam = {
            url: `${this.baseUrl}/api/health`,
            method: "GET",
            headers: { "Content-Type": "application/json" },
        };
        const response = await requestUrl(params);
        return response.json as HealthResponse;
    }

    /** 获取采集列表 */
    async listCollections(params?: {
        status?: string;
        platform?: string;
        since?: string;
        page?: number;
        size?: number;
    }): Promise<CollectionListResponse> {
        const query = new URLSearchParams();
        if (params?.status) query.set("status", params.status);
        if (params?.platform) query.set("platform", params.platform);
        if (params?.since) query.set("since", params.since);
        if (params?.page) query.set("page", params.page.toString());
        if (params?.size) query.set("size", params.size.toString());

        const queryStr = query.toString();
        const path = `/api/collections${queryStr ? "?" + queryStr : ""}`;
        return this.request<CollectionListResponse>("GET", path);
    }

    /** 获取采集详情 */
    async getCollection(id: string): Promise<CollectionDetail> {
        return this.request<CollectionDetail>("GET", `/api/collections/${id}`);
    }

    /** 更新采集状态 */
    async updateCollection(
        id: string,
        update: { status?: string; tags?: string[]; category?: string }
    ): Promise<CollectionDetail> {
        return this.request<CollectionDetail>(
            "PATCH",
            `/api/collections/${id}`,
            update
        );
    }

    /** 批量获取所有 ready 状态的采集（自动翻页） */
    async fetchAllReady(): Promise<CollectionBrief[]> {
        const allItems: CollectionBrief[] = [];
        let page = 1;
        const size = 50;
        let hasMore = true;

        while (hasMore) {
            const resp = await this.listCollections({
                status: "ready",
                page,
                size,
            });
            allItems.push(...resp.items);
            hasMore = resp.has_more;
            page++;
        }

        return allItems;
    }

    /** 测试连接 */
    async testConnection(): Promise<{ success: boolean; message: string }> {
        try {
            const health = await this.health();
            return {
                success: true,
                message: `连接成功! Server v${health.version}, 状态: ${health.status}, 待同步: ${health.stats.ready}`,
            };
        } catch (error) {
            return {
                success: false,
                message: `连接失败: ${error instanceof Error ? error.message : String(error)}`,
            };
        }
    }
}
