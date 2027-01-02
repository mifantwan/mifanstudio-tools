import { previewIndex } from './scripts/preview-index.js';
import Encore from '@symfony/webpack-encore';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('.', import.meta.url));
const legacyTheme = !['development', 'production', 'test', 'undefined'].includes(process.env.NODE_ENV)
    && process.env.NODE_ENV;
const theme = process.env.THEME || legacyTheme || 'local';
const profiles = fs.readdirSync(path.join(root, 'env'))
    .filter(name => /^\.[\w-]+\.env$/.test(name))
    .map(name => name.slice(1, -4));
if (!profiles.includes(theme)) {
    throw new Error(`Unknown theme "${theme}". Choose from ${profiles.join(', ')}`);
}
const profile = path.join(root, 'env', `.${theme}.env`);
const { error } = dotenv.config({ path: profile, quiet: true });
if (error) throw error;

if (!Encore.isRuntimeEnvironmentConfigured()) {
    Encore.configureRuntimeEnvironment(process.env.NODE_ENV === 'production' ? 'production' : 'dev');
}
const production = Encore.isProduction();
const { PROJECT_DOMAIN: domain, PROJECT_PLATFORM: platform,
    PROJECT_SOURCE: source, PROJECT_DEST: dest } = process.env;
if (!source || !dest || !/^[\w-]+$/.test(domain || '')) {
    throw new Error(`Check PROJECT_SOURCE, PROJECT_DEST and PROJECT_DOMAIN in ${profile}`);
}
const input = path.resolve(root, source, domain);
const output = path.resolve(root, dest, domain);
console.log(`Building ${theme} (${platform}) → ${output}/assets`);

const platformEntries = {
    default: [],
    shopify: ['products', 'collections', 'collection-list', 'single-post', 'blogs', 'pages', 'search', 'lost', 'giftcard', 'cart', 'account', 'password'],
    wordpress: ['singlepost', 'blogs', 'pages', 'store', 'singleproduct', 'cart', 'checkout', 'account', 'lost'],
    custom: ['pages'],
    storefront: ['home'],
    aichannels: ['home', 'catalog', 'product', 'contact'],
};

if (!Object.hasOwn(platformEntries, platform)) {
    throw new Error(`Unsupported PROJECT_PLATFORM in ${profile}: ${platform}`);
}

Encore.setOutputPath(path.join(output, 'assets'))
    .setPublicPath('/assets')
    .disableSingleRuntimeChunk()
    .enableSourceMaps(!production)
    .enableSassLoader(options => { options.api = 'modern-compiler'; })
    .enablePostCssLoader()
    .configureBabel(config => { config.plugins.push('@babel/plugin-transform-runtime'); });

const protectedRelease = theme === 'tokocece-dists' && production;
if (protectedRelease) {
    const { signRelease } = await import('./sources/tokocece/access/sign.mjs');
    const release = signRelease();
    Encore.configureCssLoader(options => {
        options.modules = { auto: true, namedExport: true, localIdentName: 'tc-[hash:base64:12]' };
    });
    Encore.configureDefinePlugin(definitions => {
        definitions.__TC_RELEASE__ = JSON.stringify(release);
    });
    console.log('Off-domain access expires', new Date(JSON.parse(atob(release.payload)).expires).toISOString());
}

const layers = ['tokens', 'elements', 'components', 'sections', 'pages'];
const resolveLayerStyle = layer => [
    path.join(input, 'css', `${layer}.css`),
    path.join(input, 'sass', `${layer}.sass`)
].find(file => fs.existsSync(file));
const layered = platform === 'default' && layers.every(layer => Boolean(resolveLayerStyle(layer)));
if (layered) {
    for (const layer of layers) {
        const name = domain + '-' + layer;
        const style = resolveLayerStyle(layer);
        const script = path.join(input, 'js', layer + '.js');
        if (fs.existsSync(script)) {
            const entries = [style, script];
            if (protectedRelease && layer === 'elements') {
                entries.push(path.join(input, 'access/release.js'));
            }
            Encore.addEntry(name, entries);
        } else {
            Encore.addStyleEntry(name, style);
        }
    }
    const fonts = path.join(input, 'fonts');
    if (fs.existsSync(fonts) && fs.readdirSync(fonts).some(name => /-OFL\.txt$/.test(name))) {
        Encore.copyFiles({
            from: fonts,
            pattern: /-OFL\.txt$/,
            to: 'fonts/[name].[ext]'
        });
    }
} else {
    const tokens = resolveLayerStyle('tokens');
    if (tokens) {
        Encore.addStyleEntry(domain + '-tokens', tokens);
    }

    for (const entry of ['preloader', 'app', 'framework', 'library']) {
        // Existing Shopify templates reference apps.js and frameworks.js.
        const plural = platform === 'shopify' && ['app', 'framework'].includes(entry);
        Encore.addEntry(`${domain}-${entry}${plural ? 's' : ''}`, path.join(input, 'js', entry + '.js'));
    }
    for (const entry of platformEntries[platform]) {
        Encore.addEntry(`${domain}-${entry}`, path.join(input, 'js', platform, entry + '.js'));
    }
}

const images = path.join(input, 'images');
if (fs.existsSync(images)) {
    Encore.copyFiles({
        from: images,
        pattern: /\.(png|jpe?g|svg|webp|avif|gif|ico)$/i,
        to: 'images/[path][name].[ext]'
    });
}

const config = await Encore.getWebpackConfig();
// Encore appends style-only entries after scripts. Load tokens first.
const tokenEntry = domain + '-tokens';
if (layered) {
    const ordered = Object.fromEntries(layers.map(layer => {
        const key = domain + '-' + layer;
        return [key, config.entry[key]];
    }));
    config.entry = { ...ordered, ...config.entry };
    // Keep production font URLs relative to the CSS when assets move.
    if (production) config.output.publicPath = 'auto';
} else if (config.entry[tokenEntry]) {
    config.entry = { [tokenEntry]: config.entry[tokenEntry], ...config.entry };
}
if (path.dirname(output) === path.join(root, 'preview')) {
    config.plugins.push(previewIndex(output, domain));
}
config.cache = {
    type: 'filesystem',
    name: `${theme}-${config.mode}-${Encore.isDevServer() ? 'server' : 'disk'}`,
    buildDependencies: {
        config: [fileURLToPath(import.meta.url), profile,
            ...['postcss.config.js', '.browserslistrc', 'package-lock.json'].map(file => path.join(root, file))]
    }
};
Object.assign(config.output, {
    clean: production,
    filename: '[name].js',
    chunkFilename: production ? '[name].[contenthash:8].js' : '[name].js',
    ...(!layered && { library: { type: 'var', name: 'MifanStudio' } }),
    globalObject: 'this'
});

// Templates load entries independently. Only split lazy imports.
config.optimization.splitChunks = { chunks: 'async' };
// Independent layer runtimes can receive the same lazy module in either load order.
if (layered) config.optimization.usedExports = 'global';
config.optimization.emitOnErrors = false;
config.devtool = production ? false : 'eval-cheap-module-source-map';
if (Encore.isDevServer()) {
    process.env.WEBPACK_DEV_SERVER_BASE_PORT = process.env.PORT || '8080';
    config.devServer = {
        ...config.devServer,
        host: process.env.DEV_BIND || '127.0.0.1',
        allowedHosts: process.env.DEV_HOST ? process.env.DEV_HOST.split(',').map(host => host.trim()).filter(Boolean) : 'auto',
        client: {
            ...config.devServer.client,
            webSocketURL: 'auto://0.0.0.0:0/ws',
            ...(theme === 'tokocece' && {
                overlay: {
                    errors: true,
                    warnings: true,
                    // Firefox iOS injects reader scripts into the page before its bridge is ready.
                    // Webpack serializes this predicate into the browser, so keep it self-contained.
                    runtimeErrors: error => {
                        const message = String(error?.message || error).trim();
                        const missingBridge = /^(?:Uncaught\s+)?(?:ReferenceError:\s*)?(?:can['’]t (?:find )?variable:\s*__firefox__|__firefox__ is not defined)$/i;
                        const bridgeAccess = /evaluating ['"]window\.__firefox__(?:\.|\[|['"])/i;
                        return !missingBridge.test(message) && !bridgeAccess.test(message);
                    }
                }
            })
        },
        headers: {
            'Cache-Control': 'no-store',
            ...(theme === 'tokocece' && { 'X-Robots-Tag': 'noindex, nofollow' })
        },
        static: { directory: output, watch: false },
        // Webpack already watches bundled sources. Watch preview pages separately.
        watchFiles: {
            paths: path.join(output, '**/*.html'),
            options: { ignored: path.join(output, 'assets', '**/*'), ignoreInitial: true }
        },
        hot: false,
        liveReload: true,
        open: process.env.OPEN !== 'false',
        port: 'auto',
        devMiddleware: { publicPath: '/assets/', writeToDisk: false }
    };
}

config.resolve = {
    ...config.resolve,
    fallback: {
        path: path.resolve(root, 'node_modules/path-browserify'),
        fs: false,
        crypto: false,
        stream: false,
        util: false,
        buffer: false,
        process: false
    }
};

export default config;
