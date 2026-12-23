import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const sourceHtmlPath = path.join(rootDir, 'index.source.html');
const indexHtmlPath = path.join(rootDir, 'index.html');
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');

// Step 1: Restore Vite entry template temporarily so Vite bundles from /src/main.tsx
if (!fs.existsSync(sourceHtmlPath)) {
  throw new Error('Missing index.source.html template.');
}
fs.copyFileSync(sourceHtmlPath, indexHtmlPath);

// Step 2: Run production Vite build
execSync('npx vite build', {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production' },
});

// Step 3: Read bundled HTML, CSS, and JS
const builtHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const assetFiles = fs.readdirSync(distAssetsDir);
const cssFiles = assetFiles.filter((file) => file.endsWith('.css'));
const jsFiles = assetFiles.filter((file) => file.endsWith('.js'));

if (jsFiles.length !== 1) {
  throw new Error(`Expected 1 JS bundle, found ${jsFiles.length}: ${jsFiles.join(', ')}`);
}
if (cssFiles.length > 1) {
  throw new Error(`Expected at most 1 CSS bundle, found ${cssFiles.length}: ${cssFiles.join(', ')}`);
}

const cssContent = cssFiles.length
  ? fs.readFileSync(path.join(distAssetsDir, cssFiles[0]), 'utf8').replace(/<\/style/gi, '<\\/style')
  : '';
const jsContent = fs
  .readFileSync(path.join(distAssetsDir, jsFiles[0]), 'utf8')
  .replace(/<\/script/gi, '<\\/script');

// Step 4: Remove external bundle tags and inline CSS in <head> and JS at end of <body>
let singleHtml = builtHtml
  .replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/?assets\/[^"']+\.css["'][^>]*\/?>/gi, '')
  .replace(/<script\b[^>]*type=["']module["'][^>]*src=["']\/?assets\/[^"']+\.js["'][^>]*><\/script>/gi, '');

if (cssContent) {
  singleHtml = singleHtml.replace('</head>', () => `    <style>\n${cssContent}\n    </style>\n  </head>`);
}

singleHtml = singleHtml.replace(
  '</body>',
  () => `    <script>\n${jsContent}\n    </script>\n  </body>`,
);

// Step 5: Write final self-contained single-file HTML to /index.html
fs.writeFileSync(indexHtmlPath, singleHtml, 'utf8');

// Step 6: Keep Service Worker sw.js beside root index.html for static hosting
const publicSwPath = path.join(rootDir, 'public', 'sw.js');
if (fs.existsSync(publicSwPath)) {
  fs.copyFileSync(publicSwPath, path.join(rootDir, 'sw.js'));
}

const sizeKb = (Buffer.byteLength(singleHtml, 'utf8') / 1024).toFixed(1);
console.log(`Generated self-contained /index.html (${sizeKb} KB)`);
