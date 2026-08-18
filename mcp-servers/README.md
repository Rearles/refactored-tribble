# mcp-servers

npm workspace root for the `assist-*` MCP servers and their shared helpers.

```
mcp-servers/
├── package.json          workspace root (workspaces, root build/smoke-test scripts)
├── shared/                @rearles/mcp-shared — textResult, jsonResult, formatMarkdown
├── assist-memory/         memory_* tools — reusable lessons (SQLite + FTS5)
├── assist-project/        project_* tools — project-scoped facts (SQLite + FTS5)
└── assist-skill/          skill_* tools — skill observations/backlog (SQLite + FTS5)
```

Each server depends on `@rearles/mcp-shared` as a normal npm dependency; inside
this workspace it resolves to a symlink (`node_modules/@rearles/mcp-shared -> ../shared`)
rather than a registry fetch — no publish is needed to build/run locally.

## Node version

`assist-memory`'s storage layer (`better-sqlite3`) is a native module and must
be built and run under **Node 22**, not whatever the default `node` on PATH
is. `node-gyp` (the native build tool) reads the first `node` on `PATH`, not
the `npm` binary you invoke — `nvm use` alone does not reliably change that
for non-interactive/scripted shells. Prepend the Node 22 bin dir explicitly:

```bash
export N22=/Users/ryan/.nvm/versions/node/v22.22.3/bin
PATH="$N22:$PATH" "$N22/npm" install
PATH="$N22:$PATH" "$N22/npm" run build
```

## Local development

```bash
npm install        # installs + links all 4 workspace packages
npm run build       # builds shared first, then the 3 servers
npm run smoke-test   # runs each server's smoke-test in turn
```

`.mcp.json` at the repo root points each server's `command` at the Node 22
binary directly and each `args` at its `dist/index.js` — unaffected by this
workspace layout, since `dist/` output paths didn't change.

## Publishing to GitHub Packages

Servers are configured (`publishConfig.registry`) to publish to
`https://npm.pkg.github.com` under the `@rearles` scope, so other repos can
`npm install @rearles/assist-memory` instead of using an absolute path in
`.mcp.json`. **Publishing is a manual step — nothing here runs it for you.**

### One-time setup (per machine)

Add to `~/.npmrc` **both** lines — the scope mapping is required, not just
the token, or installs of `@rearles/...` will still hit the public registry
and 404:

```
@rearles:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=<PAT with write:packages (publish) / read:packages (install)>
```

Generate the PAT at github.com → Settings → Developer settings → Personal
access tokens (classic works; fine-grained needs the Packages permission).

### Publish order matters

`shared` must be published **before** the 3 servers — each server declares
`@rearles/mcp-shared` as a real dependency, and once installed outside this
workspace (no symlink available), npm needs to actually fetch it from the
registry.

```bash
cd shared          && npm publish
cd ../assist-memory && npm publish
cd ../assist-project && npm publish
cd ../assist-skill   && npm publish
```

### Consuming from another repo

```
# that repo's ~/.npmrc needs the same two lines as above
npm install @rearles/assist-memory @rearles/assist-project @rearles/assist-skill
```

Each package ships a `bin` entry, so once installed you can also invoke it
directly: `npx @rearles/assist-memory`.
