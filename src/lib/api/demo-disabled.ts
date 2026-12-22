// Stand-in for demo.ts in production builds without VITE_DEMO_MODE (see vite.config.ts).
// APP_MODE is never "demo" in those builds, so nothing here is reached in practice.
import { ApiError, type Backend } from "./types";

const off = async (): Promise<never> => {
  throw new ApiError(500, "demo_disabled", "El modo demo no está incluido en esta publicación.");
};

export const demoBackend = new Proxy({} as Backend, { get: () => off });
export async function resetDemo(): Promise<void> {}
