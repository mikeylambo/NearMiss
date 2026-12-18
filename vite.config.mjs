import {defineConfig} from 'vite';
// three.js is ~60% of the bundle and changes far less often than the game, so it gets its own long-cached chunk.
export default defineConfig({server:{proxy:{'/ws':{target:'ws://127.0.0.1:8080',ws:true,changeOrigin:false}}},build:{chunkSizeWarningLimit:900,rollupOptions:{output:{manualChunks:id=>id.includes('node_modules/three/')?'three':undefined}}}});
