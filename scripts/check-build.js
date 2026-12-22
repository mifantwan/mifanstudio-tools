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
        const layered = theme === 'mifan-my';
        if (layered) {
            const layers = ['tokens', 'elements', 'components', 'sections', 'pages'];
            assert.deepEqual(Object.keys(entrypoints), layers.map(layer => theme + '-' + layer));
            for (const layer of layers) {
                const name = theme + '-' + layer;
                assert.deepEqual(entrypoints[name].css, ['/assets/' + name + '.css']);
            }
            const css = readFileSync(join(assets, theme + '-elements.css'), 'utf8');
            const fonts = [...css.matchAll(/url\(["']?(fonts\/[^"')]+)["']?\)/g)];
            assert.equal(fonts.length, 2);
            for (const [, file] of fonts) assert.ok(existsSync(join(assets, file)), file);
            assert.ok(existsSync(join(assets, 'fonts/SourceSerif4-OFL.txt')));
        } else {
            assert.ok(entrypoints[theme + '-preloader']);
        }
        const tokens = theme + '-tokens';
        if (existsSync(join('sources', theme, 'sass', 'tokens.sass'))) {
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
