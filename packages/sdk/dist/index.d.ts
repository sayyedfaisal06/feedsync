export interface FeedSyncOptions {
    apiUrl: string;
    apiKey?: string;
    onReconnect?: (attempt: number, delay: number) => void;
    onError?: (err: unknown) => void;
}
export interface FeedEvent {
    id: string;
    user_id: string;
    type: string;
    data: Record<string, unknown>;
    created_at: string;
}
export interface TrackParams {
    userId: string;
    type: string;
    data?: Record<string, unknown>;
}
export interface GetEventsParams {
    userId?: string;
    type?: string;
    limit?: number;
    offset?: number;
}
export interface Stats {
    total_events: number;
    unique_users: number;
    events_per_minute: number;
    by_type: {
        type: string;
        count: number;
    }[];
}
export declare class FeedSync {
    private apiUrl;
    private apiKey?;
    private onReconnect?;
    private onError?;
    constructor(options: FeedSyncOptions);
    private bearerHeaders;
    track(params: TrackParams, retries?: number): Promise<FeedEvent>;
    getEvents(params?: GetEventsParams): Promise<FeedEvent[]>;
    getFeed(userId: string, limit?: number): Promise<FeedEvent[]>;
    getStats(): Promise<Stats>;
    subscribe(userId: string | null, onEvent: (event: FeedEvent) => void): () => void;
}
