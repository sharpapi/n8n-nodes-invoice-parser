# @sharpapi/n8n-nodes-invoice-parser

One n8n community package with one regular node, `sharpApiInvoiceParser`, calling
SharpAPI's `/finance/parse_invoice` endpoint, and one credential, `sharpApiApi`
("SharpAPI API").

It is one of three sibling repositories, each a standalone package:

| Repository | Package | Node |
| --- | --- | --- |
| `sharpapi/n8n-nodes-invoice-parser` | `@sharpapi/n8n-nodes-invoice-parser` | `sharpApiInvoiceParser` |
| `sharpapi/n8n-nodes-resume-job-match-score` | `@sharpapi/n8n-nodes-resume-job-match-score` | `sharpApiResumeJobMatchScore` |
| `sharpapi/n8n-nodes-resume-parser` | `@sharpapi/n8n-nodes-resume-parser` | `sharpApiResumeParser` |

Locally they sit side by side in `~/p/sharpapi/`. Only `dist/`,
`package.json`, `README.md`, `CHANGELOG.md`, `LICENSE.md` and `index.js`
reach npm (`files: ["dist"]`); tests and examples stay in git.

---

## Where things stand — 2026-12-02

**Why separate repositories.** n8n's manual review of
`@sharpapi/n8n-nodes-sharpapi` (1.0.4, all three nodes in one package) failed
with "[HIGH] Multiple regular nodes in a single package". We split it into
three packages in one monorepo, `sharpapi/n8n-nodes-sharpapi`, and published
1.0.0 of each from there. n8n then said one repository may not hold several
nodes either, so each package moved into a repository of its own, imported
from monorepo commit `9dd696a` (the commit tagged `invoice-parser-v1.0.0` there, and
the one 1.0.0 was published from). History before the import lives in the
monorepo.

`@sharpapi/n8n-nodes-sharpapi` (1.0.4, `latest`) stays on npm and is **not**
deprecated, by decision. Its history is `CHANGELOG.md` in the monorepo.

`@sharpapi/n8n-nodes-invoice-parser@1.0.0` is on npm, but its `repository` still points at the monorepo,
with `directory: packages/invoice-parser`. The next release, 1.0.1, is the first from
this repository and fixes that.

| Gate | State |
| --- | --- |
| `npm run typecheck` | pass |
| `npm test` | 53 passing, no network |
| `npm run lint` | **0 errors, 0 warnings** |
| `npm run build` | pass |

**One credential across three packages, verified on n8n 2.45.7** with all
three tarballs installed in `~/.n8n/nodes` as a real community install: each
package loads; `/types/credentials.json` lists `sharpApiApi` three times, but
the editor keys credential types by name, so the user sees one; a single saved
credential saves in a workflow with all three nodes, and a CLI execution ran
all three end to end against a local fake SharpAPI with the key sent to
SharpAPI and not to the file download. n8n keeps the *last-loaded* package's
`supportedNodes` for the credential, which only matters to credentials with
`restrictToSupportedNodes` (ours has none) or without a `test` (ours has one).

### Next

1. Create `sharpapi/n8n-nodes-invoice-parser` on GitHub (public) and push `main`.
   `origin` is already set.
2. On npm, point the package's trusted publisher at this repository (owner
   `sharpapi`, repo `n8n-nodes-invoice-parser`, workflow `publish.yml`, *allow
   `npm publish`* ticked). The provenance of every later release names this
   repository, so a publisher still set to the monorepo would reject it.
3. Release 1.0.1 with `npm run release`; see *Releasing*.
4. Answer the reviewer and submit the package in the n8n portal.
5. Record the verification video against the published version: install from
   npm, credential test, the main actions, and the node as an AI Agent tool
   with a File URL.

### Open n8n UX guideline items

Not hard requirements, but likely review comments.

- "Simplify Output" strips the job envelope but keeps every field. The UX
  guidelines reserve "Simplify" for at most 10 fields, and want an Output
  option (Simplified / Raw / Selected fields) on AI tool nodes with more.
- Error messages should say what happened and how to fix it, without "fail"
  and friends: `The SharpAPI job failed`, and the `did not say where to collect
  the result` description, which is a raw JSON dump.

### Known, not blocking

- Nothing is known about behaviour on large or low-quality scans. Everything
  tested was a single-page text-layer PDF finishing in under 30 seconds.

## Ground rules

**Zero runtime dependencies.** `n8n-workflow` is a peer dependency, present in
`devDependencies` only for building. Test dependencies are dev-only and never
ship, because `files` is `dist` alone.

**Node code must not touch environment variables or the file system.** n8n
verification forbids it, and its lint rules allow imports of `n8n-workflow` and
little else under `nodes/` and `credentials/`. Tests may.

**Everything user-facing stays in English** — parameter labels, descriptions,
error messages, README.

**Secrets never reach git.** `.env` is gitignored. Never echo an API key into a
terminal, a log or a commit.

**Nothing leaves this machine without being asked for.** No `npm publish`, no
`gh repo create`, no push.

## Workflow

```bash
npm run setup       # npm install --ignore-scripts, see below
npm run typecheck   # tsc --noEmit
npm test            # vitest, no network
npm run lint        # n8n-node lint, must stay completely empty
npm run build       # n8n-node build, then copy-codex.mjs
npm run dev         # Node 24: a local n8n with this package linked
npm run release     # see Releasing
```

## Layout

```
nodes/SharpApiInvoiceParser/      the node: .node.ts, .node.json codex, icon pair
nodes/shared/              GenericFunctions, Languages, Config: same in all three repositories
credentials/               the shared credential and its brand icon pair: same in all three
tests/                     vitest suite, .mts on purpose, see below
examples/invoice-parser.json      example workflow, linked from the README
copy-codex.mjs             build step, see below
```

## Code shared with the sibling repositories

`nodes/shared/`, `credentials/`, `copy-codex.mjs`, `eslint.config.mjs`,
`tsconfig.json`, `index.js`, `LICENSE.md`, `.github/workflows/` and every file
in `tests/` except `tests/helpers/node.mts` and `tests/invoice-parser.test.mts` are
byte-identical across the three repositories. Nothing enforces that any more:
the monorepo's sync script and its drift test went with the split. A change to
any of them belongs in all three, in the same words. Check with, from
`~/p/sharpapi`:

```bash
diff -r n8n-nodes-resume-parser/nodes/shared n8n-nodes-invoice-parser/nodes/shared
diff -r n8n-nodes-resume-parser/credentials  n8n-nodes-invoice-parser/credentials
diff -r -x node.mts -x resume-parser.test.mts -x invoice-parser.test.mts \
  n8n-nodes-resume-parser/tests n8n-nodes-invoice-parser/tests
```

The credential matters most. All three packages define `sharpApiApi` so one
saved key serves every SharpAPI node, and n8n keeps one definition per name:
if the copies drift, which one a user gets depends on load order. Never give
it `restrictToSupportedNodes` either: n8n keeps only the last-loaded package's
`supportedNodes`, so the restriction would lock out the other two nodes. A test
pins that.

The shared test suites run against `NodeUnderTest`, `ENDPOINT_PATH` and
`BASE_PARAMS` from `tests/helpers/node.mts`, the one helper that differs.
Tests that only make sense for this node live in `tests/invoice-parser.test.mts`.

## Icons

**Format.** SVG or PNG. `IconFile` in n8n-workflow is
`` `file:${string}.svg` `` or `` `file:${string}.png` ``. Use SVG; every n8n
scaffold and every first-party node does.

**Size.** No enforced dimensions — the lint rules check existence and the
`file:` protocol, nothing else. What matters is a **square `viewBox`**, because
n8n scales the icon into a square slot and a non-square canvas is the usual
cause of a distorted icon. Any square value is fine. A test asserts squareness
on every SVG beside the node or the credential.

**Placement.** An icon path resolves relative to the file declaring it, so each
pair sits beside its declaration:

```
nodes/SharpApiInvoiceParser/invoice-parser.svg        light theme
nodes/SharpApiInvoiceParser/invoice-parser.dark.svg   dark theme
credentials/sharpapi.svg / .dark.svg    the SharpAPI brand
```

The credential belongs to the service, not to a node, hence the brand icon.

**The artwork.** Node icons are line glyphs on a transparent background:
document with a person (resume parser), a receipt (invoice parser), and the
document with a check badge (match score). Ink is `#1E293B` (light) /
`#E2E8F0` (dark); the accent is the SharpAPI brand blue, `#0080FF` (light) /
`#4DA6FF` (dark). The credential icon is the SharpAPI logo, the `#API` frame
from the platform's `public/logo.svg`, rebuilt as pure paths: that file sets
the text live in Nunito, which n8n would not have, so the letters were
converted to outlines from Nunito Regular (OFL, Google Fonts) at the exact size
and position in `logo.svg`. It is padded like the platform's
`logo600-square-transparent.png`.

**Which variant is which.** `light` is the icon used in the **light** theme, so
it wants darker ink; `dark` is for the dark theme and wants lighter ink.

**The two files must genuinely differ.** `icon-validation` raises
`lightDarkSame` if `light` and `dark` resolve to the same path.

**Do not go back to a single icon file.** It only warns rather than errors, but
a themed pair is what makes lint output completely empty, and empty lint is
worth keeping for the verification review.

`n8n-node build` copies `**/*.{png,svg}` into `dist`, so both variants ship with
no extra step.

## Things that will trip you up

**Install with `--ignore-scripts`, locally and in CI.** `n8n-workflow` pulls
`isolated-vm` 6.1.2 through `@n8n/expression-runtime`. It ships prebuilds for
Node 22 and 24 only, and its source build fails against Node 26's V8 headers
(reproduced in Docker). Node 26 is the current LTS, so `lts/*` in the
workflows picks it, and a plain `npm ci` dies on its first step. Nothing here
evaluates n8n expressions, so skipping the build is safe. `npm run setup`
does this locally; both workflows run `npm ci --ignore-scripts`.

**Lint fails falsely in a directory just below `/`.** The `no-credential-reuse`
rule finds `package.json` by walking up from the node file, and its loop stops
before checking a directory directly under the root. In `/w` it never reads
`/w/package.json` and reports `sharpApiApi` as another package's credential.
GitHub's `/home/runner/work/<repo>/<repo>` and any normal checkout are deep
enough; use a deep path for Docker rehearsals.

**Installs are slow, and must not be interrupted.** `@n8n/node-cli` pulls
roughly 700 MB. Killing an install mid-flight leaves `node_modules/.bin`
unlinked, so `npm run lint` fails with `n8n-node: command not found` even
though everything looks installed. The next install layers on top and silently
omits packages. Check that `node_modules/.bin/n8n-node` exists before
believing an install worked.

**`npm run dev` needs Node 24.** It runs `npx n8n@latest`, which refuses Node
22 (`.nvmrc` says 24, so `nvm use`). If n8n then crashes with `Could not
initialize the vm expression engine`, the npx cache holds an `isolated-vm`
compiled for another Node version: its `build/` wins over the bundled prebuilds.
Delete the stale `~/.npm/_npx/<hash>/node_modules/isolated-vm/build`, or the
whole `<hash>` directory, and rerun.

**Do not put comments in `eslint.config.mjs`.** `"strict": true` in the `n8n`
block requires it byte identical to the default, and `n8n-node lint` refuses to
run otherwise. Explanations belong in this file.

**Tests are `.mts`, and must stay that way.** `n8n-node lint` runs `eslint .`,
and the config applies n8n's community node rules to every `**/*.ts` in the
repo. A `.ts` test importing `vitest` or `node:fs` fails lint, and the config
cannot be changed under strict mode. The config does not match `.mts`, so ESLint
skips the tests while they keep their types.

**The codex file has to be copied into `dist` by hand.** `n8n-node build`
copies only `**/*.{png,svg}` and `**/__schema__/**/*.json`, so `copy-codex.mjs`
runs after it. Without that, the node is unfindable by anything except the
words in its display name. The `codex` field on the node description is **not**
a substitute: the type accepts it and n8n ignores it. Verified on 2.32.6, where
a term present only in an inline alias returned nothing.
`copy-codex.mjs` treats every directory under `nodes/` except `shared/` as a
node.

**Keep collection options alphabetical by display name.** n8n's lint rule
requires it.

**Do not turn `declaration` or `incremental` back on.** `*.credentials.d.ts`
fails the community package scan's filename rule, and the incremental cache
either ships as 211 kB of dead weight or, if relocated outside `dist`, survives
`rm -rf dist` and makes the next build emit nothing at all.

**The example workflow uses the published node type,**
`@sharpapi/n8n-nodes-invoice-parser.sharpApiInvoiceParser`. A node loaded from a custom extensions directory
registers as `CUSTOM.sharpApiInvoiceParser` instead, so an example rebuilt in a local
n8n needs its type rewritten before it is committed. The Read file step points
at a placeholder path, `/path/to/<document>.pdf`. Nothing but workflow JSON in
`examples/` counts as an example, except `examples/sample-invoice.pdf`: a fictional invoice, served from GitHub raw for tool demos, and linked from the README.

**AI Agent tools never see binary data.** n8n starts a tool node with an item
holding only the arguments the model chose (`{json: {}}` when it chose none),
not the trigger's item, so `assertBinaryData` fails even when the chat upload
sits right there on the Chat Trigger as `data0`. Verified on n8n 2.45 with Agent
3.1. That is why the node has the File URL input type, which is how a tool
gets its file. The download uses `httpRequest`, never the authenticated
helper, so the SharpAPI key is not sent to the file's host; a test pins that.

**Do not poll the `status_url` the API advertises.** It is the 5-segment generic
URL, and segment count is what decides whether `result` comes back decoded — at
5 it does not, you get an escaped JSON string. The node builds
`{baseUrl}{endpoint}/job/status/{job_id}` instead, which is 7 segments and
returns real objects and arrays. `/job/result/{uuid}` is a decoy: it returns a
string for non-marketplace keys and 404s until the job succeeds, so it cannot
drive a polling loop.

`GenericFunctions.parseResult` still exists as a safety net for the one path
that can still yield a string: the fallback that follows `status_url` when no
`job_id` comes back.

**Verify field names and validation against the SharpAPI backend's
FormRequests**, not the Postman collections, which are stale in places. Send
`language` only when the endpoint actually reads it, and keep the accepted
formats in the README matching the server's `mimes:` rule, or users hit a 422
on a format the README promised.

## Releasing

Publishing runs from GitHub Actions, never from a laptop: `n8n-node release`
only sets `NPM_CONFIG_PROVENANCE` when it detects CI, and n8n has required
provenance for community nodes since 2026-05-01.

```bash
# on main, clean tree
GITHUB_TOKEN=$(gh auth token) npm run release   # lints, builds, bumps, changelogs, commits, tags, pushes
```

Tags are bare versions, `1.0.1`, n8n-node's default. The tag push triggers
`.github/workflows/publish.yml`, which checks the tag matches `package.json`
and runs `npm run release` again, which in CI is lint, build, `npm publish`
with provenance. Do not replace that workflow with a hand-written one — an
earlier attempt called `npx release-it` with no `release-it` dependency and no
config.

This repository has no tags yet; the monorepo tagged 1.0.0 as
`invoice-parser-v1.0.0`. With no tag to start from, the first release's changelog
lists every commit since the import.

**The local release asks questions.** release-it's `-n` here is not
non-interactive, so expect prompts. release-it stages with
`git add . --update`, which skips untracked files, so never delete
`CHANGELOG.md`.

**Trusted publishing, not tokens.** 1.0.0 went out from the monorepo with an
`NPM_TOKEN` secret, because a trusted publisher can only be configured on a
package that already exists. From here on, configure the trusted publisher
(see *Next*) and leave `NPM_TOKEN` unset; `publish.yml` writes a token only
when the secret exists. Then set *Require two-factor authentication and
disallow tokens* on the package.

**Keep `publishConfig.access: public` in `package.json`.** The very first
publish (2026-11-02) failed with `Can't generate provenance for new or private
package, you must set access to public`. `n8n-node release` runs a bare
`npm publish`, so the setting has to live in `package.json`.

**Keep `repository.url` pointing at this repository.** npm checks the
provenance's source repository against it and rejects a mismatch. A test pins
it.

**Bypass-2FA tokens lose direct publish around January 2027.** GitHub's
2026-07-31 changelog: they will only be able to `npm stage publish`, which a
maintainer approves with 2FA. Trusted publishers created after 2026-09-03
default to stage-only too; tick *allow `npm publish`* when adding one, or
`publish.yml` will need `npm stage publish` plus a manual approval.

**`release-it` must stay a dev dependency.** `n8n-node release` runs it via
`npm exec`, which otherwise downloads whatever release-it is newest. The
GitHub Release step needs `GITHUB_TOKEN`, hence the `gh auth token` above.

**The branch must be `main`.** `n8n-node release` passes
`--git.requireBranch main` to release-it on the command line, which no config
file can override, so on any other branch the local release refuses to run.
`ci.yml` and the README's example link assume `main` too.
