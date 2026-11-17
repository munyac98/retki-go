import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const file=(path)=>fileURLToPath(new URL(path,import.meta.url));
const aliases=Object.fromEntries(['engine','react','renderer','map-gl','mapbox','gpx'].map(name=>[`@the-mapper/${name}`,file(`./upstream/packages/${name}/src/index.ts`)]));
export default defineConfig({define:{'process.env.NODE_ENV':JSON.stringify('production')},plugins:[react()],resolve:{alias:{...aliases,'mapbox-gl':file('./mapbox-global.ts')}},build:{outDir:file('../../internal/web/assets/mapper'),emptyOutDir:true,sourcemap:false,minify:true,lib:{entry:{editor:file('./main.tsx'),preview:file('./preview.ts'),durand:file('./experiments/durand.tsx')},formats:['es'],cssFileName:'style'},rolldownOptions:{output:{entryFileNames:'[name].js',chunkFileNames:chunk=>`${chunk.name === 'src' ? 'mapper-shared' : chunk.name}-[hash].js`,assetFileNames:'[name][extname]'}}}});
