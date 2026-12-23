// Genera index.html, la página que publica GitHub Pages, a partir de src/.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/app.jsx'], bundle: true, minify: true, write: false, charset: 'utf8', legalComments: 'none',
  target: 'es2020', define: { 'process.env.NODE_ENV': '"production"' },
});
const js = outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1');
const css = execFileSync(process.execPath, ['node_modules/tailwindcss/lib/cli.js', '-i', 'src/styles.css', '--minify'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const html = readFileSync('src/index.html', 'utf8')
  .replace('<!doctype html>', () => '<!doctype html>\n<!-- Archivo generado: edita src/ y ejecuta "npm run build". -->')
  .replace('/*CSS*/', () => css.trim())
  .replace('/*JS*/', () => js.trim());
writeFileSync('index.html', html);
console.log(`index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
