import Encore from '@symfony/webpack-encore';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV = process.env.NODE_ENV;
const isDevServer = process.argv.includes('dev-server');
const isProduction = Encore.isProduction();

/**
 * Environment Configuration
 * Loads environment variables from appropriate .env file
 */
function configureEnvironment() {
    if (!Encore.isRuntimeEnvironmentConfigured()) {
        Encore.configureRuntimeEnvironment(process.env.PROJECT_DOMAIN);
    } else {
        const envPath = new URL(
            `./env/${!ENV || ENV === 'undefined' ? '.local.env' : `.${ENV}.env`}`,
            import.meta.url
        ).pathname;
        dotenv.config({ path: envPath });
    }
}

/**
 * Platform Entry Points Configuration
 * Dynamically adds entry points based on the platform (shopify, wordpress, custom)
 */
function configurePlatformEntries() {
    const platform = process.env.PROJECT_PLATFORM;
    const domain = process.env.PROJECT_DOMAIN;
    const source = process.env.PROJECT_SOURCE;

    // Core entries
    const coreEntries = ['preloader', 'app', 'framework', 'library'];
    coreEntries.forEach(entry => {
        Encore.addEntry(`${domain}-${entry}`, `./${source}/${domain}/js/${entry === 'preloader' ? 'preloader' : entry === 'app' ? 'app' : entry === 'framework' ? 'framework' : 'library'}.js`);
    });

    // Platform-specific entries
    const platformEntries = {
        shopify: ['products', 'collections', 'collection-list', 'single-post', 'blogs', 'pages', 'search', 'lost', 'giftcard', 'cart', 'account', 'password'],
        wordpress: ['singlepost', 'blogs', 'pages', 'store', 'singleproduct', 'cart', 'checkout', 'account', 'lost'],
        custom: ['pages'],
        storefront: ['home'],
        aichannels: ['home', 'catalog', 'product', 'contact'],
    };

    if (platformEntries[platform]) {
        platformEntries[platform].forEach(entry => {
            Encore.addEntry(`${domain}-${entry}`, `./${source}/${domain}/js/${platform}/${entry}.js`);
        });
    }
}

/**
 * Babel Configuration
 * Optimized for modern browsers - no unnecessary transforms
 */
function configureBabel(config) {
    // Only essential plugin for runtime helpers
    config.plugins.push('@babel/plugin-transform-runtime');
}

/**
 * Babel Preset Environment Configuration
 * Targets modern browsers with ES2025 support
 */
function configureBabelPresetEnv(config) {
    Object.assign(config, {
        useBuiltIns: false,      // Modern browsers don't need polyfills
        bugfixes: true,          // Enable bugfix transforms
        shippedProposals: true,  // Include shipped proposals
        modules: 'auto',
        targets: {
            browsers: [
                'last 2 versions',
                'Chrome >= 120',
                'Firefox >= 121',
                'Safari >= 17',
                'Edge >= 120',
                'iOS >= 17',
                'Android >= 14',
                'not dead'
            ]
        }
    });
}

/**
 * Clean Output Directory
 * Removes all contents from the build directory
 */
function cleanOutputDirectory() {
    const outputPath = `${process.env.PROJECT_DEST}/${process.env.PROJECT_DOMAIN}/assets`;
    
    if (!fs.existsSync(outputPath)) return;
    
    const removeDirectoryContents = (dirPath) => {
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            const stat = fs.statSync(filePath);
            
            if (stat.isDirectory()) {
                removeDirectoryContents(filePath);
                fs.rmdirSync(filePath);
            } else {
                fs.unlinkSync(filePath);
            }
        }
    };
    
    removeDirectoryContents(outputPath);
}

/**
 * Configure Encore Base Settings
 */
function configureEncore() {
    const domain = process.env.PROJECT_DOMAIN;
    const source = process.env.PROJECT_SOURCE;
    const dest = process.env.PROJECT_DEST;

    Encore
        .setOutputPath(`${dest}/${domain}/assets`)
        .setPublicPath('/assets')
        .enableSassLoader(options => { 
            options.api = 'modern-compiler'; 
        })
        .enablePostCssLoader(options => {
            options.postcssOptions = { 
                config: new URL('./postcss.config.js', import.meta.url).pathname 
            };
        })
        .disableSingleRuntimeChunk()
        .configureBabel(configureBabel)
        .configureBabelPresetEnv(configureBabelPresetEnv);

    // Copy static assets
    Encore.copyFiles(
        {
            from: `./${source}/${domain}/images`,
            pattern: /\.(png|jpg|jpeg|svg|JPG)$/,
            to: 'images/[path][name].[ext]'
        },
        {
            from: `./${source}/${domain}/fonts`,
            pattern: /\.(ttf|eot|woff|svg|woff2)$/,
            to: 'fonts/[path][name].[ext]'
        }
    );

    // Development-only features
    if (!isProduction) {
        Encore
            .enableSourceMaps(true)
            .enableBuildNotifications();
    }

    configurePlatformEntries();
}

// Initialize configuration
configureEnvironment();
configureEncore();

// Clean output directory before build (not in dev-server mode)
if (!isDevServer) {
    cleanOutputDirectory();
}

// Get webpack config
const webpackConfig = Encore.getWebpackConfig();
const domain = process.env.PROJECT_DOMAIN || 'local';

// Output configuration
webpackConfig.output = {
    ...webpackConfig.output,
    filename: '[name].js',
    chunkFilename: '[name].js',
    assetModuleFilename: 'assets/[name][ext]',
    library: { type: 'var', name: 'MifanStudio' },
    globalObject: 'this',
    environment: {
        arrowFunction: true,
        const: true,
        destructuring: true,
        dynamicImport: true,
        forOf: true,
        optionalChaining: true,
        templateLiteral: true
    }
};

// Enable modern JS features
webpackConfig.experiments = {
    ...webpackConfig.experiments,
    topLevelAwait: true,
    outputModule: false
};

// Remove unnecessary plugins
webpackConfig.plugins = webpackConfig.plugins.filter(
    plugin => plugin.constructor.name !== 'WebpackManifestPlugin'
);

// Optimization settings
webpackConfig.optimization = {
    ...webpackConfig.optimization,
    minimize: isProduction,
    
    // Production: no code splitting for simpler deployment
    // Development: enable code splitting for faster rebuilds
    splitChunks: isProduction ? false : {
        chunks: 'all',
        cacheGroups: {
            vendor: {
                test: /[\\/]node_modules[\\/]/,
                name: 'vendors',
                chunks: 'all',
                priority: 10,
                reuseExistingChunk: true
            },
            common: {
                name: 'common',
                minChunks: 2,
                chunks: 'all',
                priority: 5,
                reuseExistingChunk: true
            }
        }
    },
    
    // Remove unused exports
    usedExports: isProduction,
    
    // Side effects optimization
    sideEffects: isProduction
};

// Development server configuration
if (!isProduction) {
    webpackConfig.devtool = 'eval-source-map';
    webpackConfig.mode = 'development';
    
    webpackConfig.devServer = {
        ...webpackConfig.devServer,
        static: [{ 
            directory: path.join(__dirname, 'preview', domain), 
            publicPath: '/', 
            watch: true 
        }],
        hot: false,
        liveReload: true,
        watchFiles: [`preview/${domain}/**/*`],
        open: true,
        compress: true,
        port: 8080,
        headers: { 'Access-Control-Allow-Origin': '*' },
        devMiddleware: { 
            writeToDisk: true, 
            publicPath: '/assets/' 
        }
    };
} else {
    // Production-specific settings
    webpackConfig.mode = 'production';
    webpackConfig.devtool = false;  // No source maps in production
    
    // Performance hints for production builds
    webpackConfig.performance = {
        hints: 'warning',
        maxEntrypointSize: 250000,    // 250KB
        maxAssetSize: 250000          // 250KB
    };
}

// Resolve fallbacks for browser compatibility
webpackConfig.resolve = {
    ...webpackConfig.resolve,
    fallback: {
        path: path.resolve(__dirname, 'node_modules/path-browserify'),
        fs: false,
        crypto: false,
        stream: false,
        util: false,
        buffer: false,
        process: false
    }
};

// Clean output plugin for non-dev-server builds
if (!isDevServer) {
    webpackConfig.plugins.push({
        apply: (compiler) => {
            compiler.hooks.beforeRun.tap('CleanOutputPlugin', cleanOutputDirectory);
        }
    });
}

export default webpackConfig;
