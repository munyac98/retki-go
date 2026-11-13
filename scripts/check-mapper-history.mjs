import {build} from 'vite';
import {fileURLToPath} from 'node:url';
const result = await build({
 configFile: false, logLevel: 'silent',
 build: {write: false, target: 'esnext', minify: false,
  lib: {entry: fileURLToPath(new URL('./mapper-history.test.ts', import.meta.url)), formats: ['es']},
  rolldownOptions: {external: ['node:assert/strict']},
 },
});
const bundle = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk' && item.isEntry);
await import(`data:text/javascript;base64,${Buffer.from(bundle.code).toString('base64')}`);
