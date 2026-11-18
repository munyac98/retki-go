import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const result = await build({configFile: false, logLevel: 'silent', plugins: [react()],
 resolve: {alias: [
  {find: /^react(?:\/jsx-runtime)?$/, replacement: file('./mapper-hooks-harness.ts')},
  {find: '@the-mapper/map-gl', replacement: file('../web/mapper/upstream/packages/map-gl/src/index.ts')},
  {find: '@the-mapper/engine', replacement: file('../web/mapper/upstream/packages/engine/src/index.ts')},
 ]},
 build: {write: false, target: 'esnext', minify: false,
  lib: {entry: file('./mapper-async.test.ts'), formats: ['es']},
  rolldownOptions: {external: ['node:assert/strict']},
 },
});
const bundle = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk' && item.isEntry);
// Avoid embedding a huge data URL in test-failure stack traces.
try { await import(`data:text/javascript;base64,${Buffer.from(bundle.code).toString('base64')}`); }
catch (error) { console.error(error.message); process.exitCode = 1; }
