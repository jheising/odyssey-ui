import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

// `yarn dev` serves on localhost, where WebXR is allowed over plain http.
// `yarn dev:headset` serves on the LAN over self-signed https, which a headset
// browser requires before it will start an immersive session.
export default defineConfig(({ mode }) => ({
    plugins: [react(), ...(mode === "headset" ? [basicSsl()] : [])],
    resolve: {
        // The XR emulator's control panel ships its own older three.js. Two copies in
        // one page crash its renderer every frame, which stalls the VR session.
        dedupe: ["three"],
        // Use the core package's source directly, so editing it hot-reloads without a
        // build. Exact match only: its assets are still imported through the package.
        alias: [{ find: /^odyssey-ui-core$/, replacement: fileURLToPath(new URL("../core/src/index.ts", import.meta.url)) }]
    },
    server: {
        port: 5179,
        strictPort: true,
        host: mode === "headset",
        // Lets `tailscale serve` put the dev server on a tailnet address with a real
        // certificate, another way to reach it from a headset.
        allowedHosts: [".ts.net"],
        // The font lives in the core package, shared with the React Native package.
        fs: { allow: ["../.."] }
    }
}));
