# Toko Cece release access

## Hosts and builds

Edit `hosts.map` in this directory. Use lowercase DNS names, one per line. Each line ends in a space, the value 1 and a semicolon.

- `tokocece.com` permits the apex.
- `*.tokocece.com` permits all subdomain depths, including delegated or tenant-controlled hosts. Only keep this rule while all those hosts are trusted.
- A line such as `shop.example.org 1;` grants only that exact subdomain.

From the themes repository root, run these checks with Node, Python 3 and Nginx installed.

```sh
THEME=tokocece-dists npm run build
node --test sources/tokocece/access/test-release.mjs
python3 sources/tokocece/access/test-nginx.py
node sources/tokocece/check-ssr.mjs
```

A production build signs the SHA-256 host hashes and a deadline seven days after signing using a one-use ECDSA P-256 key. The build prints the UTC deadline. No private key is saved. Keep the release JS and CSS together, including both elements files. Rebuild after a host change and refresh the Nginx map in the same deployment. Revalidate the stable entry filenames in caches. Rebuilding creates a fresh deadline.

The elements script verifies the signature and checks the browser hostname. Approved HTTPS hosts have permanent access. On an unapproved host an unchanged copy becomes blank at the deadline, even in an open tab. An older release copied after its deadline blanks immediately on verification. No visitor data is collected, stored or deleted. Use HTTPS with Web Crypto on every approved site. Without Web Crypto the browser can only use the grace period and will blank even an approved site after expiry. Invalid signatures also blank the theme.

This deters reuse of the compiled theme. People who control another server can edit the files or browser clock, remove the check, disable JavaScript or take another release. The source and development preview have no expiry. Keep them private. The Webpack development server adds a noindex header. Keep its existing loopback binding and require authentication at any remote preview proxy.

## Nginx integration

1. Publish the contents of `dists/tokocece/` to the release web root, including `robots.txt`. Keep the development preview, source, and server configuration outside that root.
2. Copy `http.conf`, `server.conf` and `hosts.map` to a `tokocece/` directory beside the main nginx.conf. Include the first file once in the http context and the second in the storefront HTTPS server. Merge any existing asset or robots locations and security headers. Keep your CMS upstream and TLS configuration.

```nginx
# Inside http
include tokocece/http.conf;

# Inside the existing HTTPS server
server_name tokocece.com *.tokocece.com;
root /srv/tokocece/public;
include tokocece/server.conf;
# Keep the CMS location / here.
```

3. Route only intended domains to this server. Match DNS, certificates and server names to the list. A single wildcard certificate normally covers just one subdomain level. Redirect HTTP to HTTPS at the edge. Preserve the original Host, Origin, Referer and Fetch Metadata headers. If using a proxy, configure real client IPs only from trusted proxies. Block direct access to the origin and apply the checks before serving cached assets. Honor Vary and do not cache error responses.
4. Run `nginx -t` before reloading. Test a real catalog page and its assets. A rejected host gets 421. Recognized mirroring clients and unauthorized asset embeds get 403. Excess requests get 429. The example starts at 8 page requests and 30 asset requests per second per IP with separate bursts. Tune using traffic logs.

External links to public pages remain usable. The rules allow search rendering, including asset fetches without browser metadata. A client can omit or forge headers. The crawler list and robots file cannot authenticate visitors. Keep paid content and private data behind server-side authorization.
