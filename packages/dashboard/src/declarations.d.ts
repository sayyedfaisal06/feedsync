declare module "*.css";

interface ImportMeta {
  env: {
    VITE_API_URL?: string;
    VITE_API_KEY?: string;
    VITE_DASHBOARD_SECRET?: string;
    VITE_PROJECT_ID?: string;
    VITE_MASTER_KEY?: string;
  };
}
