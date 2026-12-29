import fs from 'node:fs';
import path from 'node:path';

export function previewIndex(directory, domain) {
    const index = path.join(directory, 'index.html');
    const start = '<!-- Encore assets -->';
    const end = '<!-- End Encore assets -->';

    return {
        apply(compiler) {
            compiler.hooks.afterEmit.tap('PreviewIndex', compilation => {
                if (compilation.errors.length) return;
                const previous = fs.existsSync(index) ? fs.readFileSync(index, 'utf8') : null;
                const html = previous ?? `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${domain}</title>
    ${start}
    ${end}
</head>
<body id="${domain}">
    <main><h1>${domain}</h1></main>
</body>
</html>
`;
                const from = html.indexOf(start);
                const to = html.indexOf(end);
                if (from < 0 || to <= from) return;

                const files = new Set();
                for (const entry of compilation.entrypoints.values()) {
                    for (const file of entry.getFiles()) files.add(file);
                }
                const styles = [];
                const scripts = [];
                for (const file of files) {
                    if (file.endsWith('.css')) styles.push(`<link rel="stylesheet" href="assets/${file}">`);
                    if (file.endsWith('.js')) scripts.push(`<script defer src="assets/${file}"></script>`);
                }
                const next = [html.slice(0, from + start.length), ...styles, ...scripts, html.slice(to)].join('\n    ');
                if (next !== previous) {
                    fs.mkdirSync(directory, { recursive: true });
                    fs.writeFileSync(index, next);
                }
            });
        }
    };
}
