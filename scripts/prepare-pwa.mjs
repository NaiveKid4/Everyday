import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const indexPath = path.join(distDir, 'index.html');
const iconSrc = path.resolve('assets', 'icon.png');
const iconDest = path.join(distDir, 'apple-touch-icon.png');
const baseUrl = (process.env.EXPO_PUBLIC_BASE_URL || '').replace(/\/$/, '');

if (!fs.existsSync(distDir) || !fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run expo export --platform web first.');
  process.exit(1);
}

// Required for GitHub Pages so directories starting with "_" (like _expo/) are served
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

if (fs.existsSync(iconSrc)) {
  fs.copyFileSync(iconSrc, iconDest);
}

let html = fs.readFileSync(indexPath, 'utf8');

const pwaHeadTags = `
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Everyday" />
  <meta name="theme-color" content="#F3F5F9" />
  <link rel="apple-touch-icon" href="${baseUrl}/apple-touch-icon.png" />
`;

// Ensure viewport-fit=cover for notched iPhones
html = html.replace(
  /<meta name="viewport" content="([^"]*)"\s*\/?>/i,
  (_match, content) => {
    const next = content.includes('viewport-fit=cover')
      ? content
      : `${content}, viewport-fit=cover`;
    return `<meta name="viewport" content="${next}" />`;
  }
);

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `${pwaHeadTags}</head>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Prepared GitHub Pages PWA bundle in dist/');
