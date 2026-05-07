interface NotificationBellProps {
    userId: string;
    apiUrl: string;
    apiKey?: string;
    limit?: number;
    zIndex?: number;
}
export declare function NotificationBell({ userId, apiUrl, apiKey, limit, zIndex, }: NotificationBellProps): import("react/jsx-runtime").JSX.Element;
export {};
