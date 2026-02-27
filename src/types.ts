/** UniCollector 插件类型定义 */

/** 插件设置 */
export interface UniCollectorSettings {
    /** 服务端地址 (如 https://your-server.com) */
    serverUrl: string;
    /** 设备 API Key */
    apiKey: string;
    /** 设备 UUID */
    deviceId: string;
    /** 采集文件存放目录 */
    targetFolder: string;
    /** Markdown 文件名模板 */
    fileNameTemplate: string;
    /** 是否在同步后自动标记 synced */
    autoMarkSynced: boolean;
    /** 状态栏显示未同步数量 */
    showStatusBar: boolean;
}

export const DEFAULT_SETTINGS: UniCollectorSettings = {
    serverUrl: "",
    apiKey: "",
    deviceId: "",
    targetFolder: "UniCollector",
    fileNameTemplate: "{{platform}}-{{title}}",
    autoMarkSynced: true,
    showStatusBar: true,
};

/** 采集列表项（概要） */
export interface CollectionBrief {
    id: string;
    url: string | null;
    source_type: string;
    platform: string;
    title: string | null;
    author: string | null;
    description: string | null;
    cover_url: string | null;
    tags: string[];
    category: string | null;
    status: string;
    process_status: string;
    user_note: string | null;
    created_at: string;
    processed_at: string | null;
}

/** 采集详情（完整） */
export interface CollectionDetail extends CollectionBrief {
    device_id: string | null;
    duration: number | null;
    content: string | null;
    comments: string | null;
    ai_summary: string | null;
    ai_tags: string[];
    platform_meta: Record<string, unknown>;
    raw_text: string | null;
    source_url: string | null;
    process_error: string | null;
    retry_count: number;
    synced_at: string | null;
    updated_at: string;
}

/** 采集列表响应 */
export interface CollectionListResponse {
    items: CollectionBrief[];
    total: number;
    page: number;
    size: number;
    has_more: boolean;
}

/** 健康检查响应 */
export interface HealthResponse {
    status: string;
    version: string;
    uptime: string;
    db_status: string;
    stats: {
        total_collections: number;
        pending: number;
        ready: number;
        synced: number;
        archived: number;
    };
}

/** 平台显示名称映射 */
export const PLATFORM_DISPLAY: Record<string, string> = {
    bilibili: "Bilibili",
    douyin: "抖音",
    zhihu: "知乎",
    weixin: "微信公众号",
    xiaohongshu: "小红书",
    twitter: "Twitter/X",
    generic: "通用",
};
