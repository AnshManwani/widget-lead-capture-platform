/**
 * Build script — bundles the widget embed script into a single minified JS file.
 * Outputs to public/widget.js so Next.js serves it as a static asset.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const outDir = path.join(__dirname, '..', '..', 'public');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

esbuild
  .build({
    entryPoints: [path.join(__dirname, 'embed.script.ts')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2018'],
    outfile: path.join(outDir, 'widget.js'),
    banner: {
      js: `/* Widget Platform Embed v1.0 | ${new Date().toISOString().split('T')[0]} */`,
    },
  })
  .then(() => {
    const stats = fs.statSync(path.join(outDir, 'widget.js'));
    console.log(`✓ Built widget.js (${(stats.size / 1024).toFixed(1)}KB)`);
  })
  .catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
  });
