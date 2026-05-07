import { createContext, useContext } from "react";

interface FeedSyncConfig {
  apiUrl: string;
  apiKey: string;
}

const FeedSyncContext = createContext<FeedSyncConfig>({
  apiUrl: "http://localhost:3001",
  apiKey: "",
});

export function FeedSyncProvider({ children }: { children: React.ReactNode }) {
  const value: FeedSyncConfig = {
    apiUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
    apiKey: import.meta.env.VITE_DASHBOARD_SECRET ?? "",
  };
  return (
    <FeedSyncContext.Provider value={value}>
      {children}
    </FeedSyncContext.Provider>
  );
}

export function useConfig() {
  return useContext(FeedSyncContext);
}
