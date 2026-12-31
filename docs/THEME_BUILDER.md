# Theme builder

Use Node 22.18+ on the 22.x line, 24.11+ on 24.x, or Node 26+. Run `npm ci` from the repository root.

| Command | Result |
| --- | --- |
| `npm run dev` | Serve locally on the first available port starting at 8081 (`PORT` overrides the starting port) with live reload and in-memory assets |
| `THEME=mifan OPEN=false PORT=8090 npm run dev` | Preview Mifan without opening a browser |
| `THEME=tokocece npm run watch` | Write development assets to disk on changes |
| `THEME=local-dists npm run build` | Build production assets in dists/local/assets |
| `npm test` | Compile themes with matching profiles in a temporary directory and check entry files |

Select a profile by its filename in env, omitting the leading dot and .env suffix. The default is local. In PowerShell set `$env:THEME = "mifan"` before running the command. Restart the server after changing profiles.
### Remote previews

Set `DEV_HOST` to one or more comma-separated hostnames without schemes, ports or paths. The Tokocece profile accepts both `themes.mifan.my.id` and `preview.tokocece.com`. For a local reverse proxy or SSH tunnel, keep the default loopback binding. Forward WebSocket connections on `/ws` for live reload.

For direct access from a trusted network, set `DEV_BIND` to the server interface address or `0.0.0.0` for all IPv4 interfaces. Restrict access to trusted clients.

```sh
DEV_HOST=preview.example.com DEV_BIND=0.0.0.0 OPEN=false NODE_ENV=mifan-my npm run dev
```

These variables can also go in `env/.mifan-my.env`. Restart the dev server after changing them.


Production replaces the contents of PROJECT_DEST/PROJECT_DOMAIN/assets on successful compilation. Keep manually maintained files outside that directory. Most profiles target preview. Deploy the entire generated directory including fonts, images and hashed lazy chunks. Use entrypoints.json for script and stylesheet names. Revalidate stable filenames on deploy.

Shopify uses the plural apps and frameworks filenames referenced by its previews. Other platforms use app and framework. Each entry runs independently without a separate vendors script.
