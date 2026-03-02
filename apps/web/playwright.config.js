import { defineConfig } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
const packageDir = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({
    testDir: "./tests",
    use: {
        baseURL: "http://127.0.0.1:5173"
    },
    webServer: {
        command: "npm run dev -- --host 127.0.0.1",
        port: 5173,
        reuseExistingServer: true,
        cwd: packageDir
    }
});
