import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["pwa-192x192.png", "pwa-512x512.png"],
            manifest: {
                name: "RallyManager",
                short_name: "RallyMgr",
                start_url: "/",
                display: "standalone",
                background_color: "#0B0F14",
                theme_color: "#00E0C6",
                icons: [
                    {
                        src: "/pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png"
                    },
                    {
                        src: "/pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png"
                    }
                ]
            },
            workbox: {
                navigateFallbackDenylist: [/^\/api\//]
            },
            devOptions: {
                enabled: false
            }
        })
    ],
    server: {
        port: Number(process.env.WEB_PORT ?? 5173)
    }
});
