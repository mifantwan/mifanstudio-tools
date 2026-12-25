import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dest = mkdtempSync(join(tmpdir(), 'theme-build-'));
try {
    for (const theme of readdirSync('sources')) {
        if (!existsSync(`env/.${theme}.env`)) continue;
        const assets = join(dest, theme, 'assets');
        mkdirSync(assets, { recursive: true });
        execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
            env: { ...process.env, THEME: theme, PROJECT_DOMAIN: theme, PROJECT_DEST: dest },
            stdio: 'inherit'
        });
        const { entrypoints } = JSON.parse(readFileSync(join(assets, 'entrypoints.json')));
        const layers = ['tokens', 'elements', 'components', 'sections', 'pages'];
        const hasLayerStyle = layer =>
            existsSync(join('sources', theme, 'css', layer + '.css')) ||
            existsSync(join('sources', theme, 'sass', layer + '.sass'));
        const layered = layers.every(hasLayerStyle);
        if (layered) {
            assert.deepEqual(Object.keys(entrypoints), layers.map(layer => theme + '-' + layer));
            for (const layer of layers) {
                const name = theme + '-' + layer;
                assert.deepEqual(entrypoints[name].css, ['/assets/' + name + '.css']);
            }
            const css = readFileSync(join(assets, theme + '-elements.css'), 'utf8');
            const fonts = [...css.matchAll(/url\(["']?(fonts\/[^"')]+)["']?\)/g)];
            assert.ok(fonts.length >= 2, `${theme} elements fonts`);
            for (const [, file] of fonts) assert.ok(existsSync(join(assets, file)), file);
            const sourceFonts = join('sources', theme, 'fonts');
            if (existsSync(sourceFonts)) {
                for (const file of readdirSync(sourceFonts).filter(name => /-OFL\.txt$/.test(name))) {
                    assert.ok(existsSync(join(assets, 'fonts', file)), file);
                }
            }
        } else {
            assert.ok(entrypoints[theme + '-preloader']);
        }
        const tokens = theme + '-tokens';
        if (hasLayerStyle('tokens')) {
            assert.deepEqual(entrypoints[tokens].css, ['/assets/' + tokens + '.css']);
        }
        for (const [name, entry] of Object.entries(entrypoints)) {
            const hasScript = layered
                ? existsSync(join('sources', theme, 'js', name.slice(theme.length + 1) + '.js'))
                : name !== tokens;
            assert.equal(entry.js?.length ?? 0, hasScript ? 1 : 0, name);
            for (const url of [...entry.js || [], ...entry.css || []]) {
                assert.ok(existsSync(join(dest, theme, url)), url);
            }
        }
        assert.ok(!readdirSync(assets).some(file => file.endsWith('.map')));
    }
} finally {
    rmSync(dest, { recursive: true, force: true });
}
