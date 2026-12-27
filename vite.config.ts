import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// The version goes up by itself with every publish: GitHub numbers its runs. The date is that of the last change.
const run = (c: string, d: string) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || d; } catch { return d; } };
const version = process.env.GITHUB_RUN_NUMBER ? `3.${+process.env.GITHUB_RUN_NUMBER! - 10}` : '2.0-test', built = run('git log -1 --format=%cI', new Date().toISOString());
// One self-contained HTML file: works from GitHub Pages, from an artifact, or straight off disk. version.json beside it tells older copies that a newer one is out.
export default defineConfig({ base: './', define: { __VERSION__: JSON.stringify(version), __BUILT__: JSON.stringify(built) }, plugins: [viteSingleFile(), { name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, built }) }); } }], build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 2000 } });
