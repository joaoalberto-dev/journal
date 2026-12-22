# Journal

A minimalist personal journal that runs entirely in the browser. No server,
no account, no network: entries live in the browser's own IndexedDB.

## Usage

- **One day, one record.** Every day has its own page (`#/day/YYYY-MM-DD`).
  Within a day, each writing session is an **entry** stamped with the time it
  started. Use **+ New entry** to start another one.
- **Notion-style editor.** Type `/` for the block menu, select text for the
  formatting toolbar, drag blocks by the `⠿` handle, and use markdown
  shortcuts (`#`, `-`, `1.`, `[]`, `>`, `` ``` ``).
- **Autosave** while you type.
- **All entries** (`#/all`) shows everything, newest first, grouped by month
  and day, with search that ignores accents and case. At the top, a **month
  calendar** marks the days you wrote; click a day to open it.
- **Works offline and can be installed** as an app (in Chrome/Edge, the
  install icon in the address bar; on a phone, "Add to Home Screen").
- **Images** that you paste or upload are stored with the entry.

### Shortcuts

| Key               | Action                              |
| ----------------- | ----------------------------------- |
| `←` / `→`         | Previous / next day                 |
| `Shift` + `←`/`→` | Previous / next day with entries    |
| `T`               | Today                               |
| `Esc`             | Leave the editor (frees the arrows) |
| `/`               | Focus search (in All entries)       |

Click the date at the top to pick a day from a calendar.

### Sync with a folder

At the bottom of All entries, **Choose a folder to sync** links the journal to
a folder on your computer (Chrome and Edge). The app keeps a `journal.json`
file there and syncs both ways: it writes right after each change, and re-reads
the folder when you return to the tab and every two minutes. If the folder is
in Dropbox, iCloud Drive, Google Drive or Syncthing, the same journal is
available on other computers. Deletions sync too.

The browser may ask for permission again between visits; when it does,
**Allow access** appears.

### Backup

Use **Export backup** (bottom of All entries) every now and then. **Import
backup** merges the file with your current entries, keeping the most recent
version of each one.

## Development

```sh
npm install
npm run dev        # development server
npm test           # unit tests (Vitest)
npm run e2e        # end-to-end tests (Playwright, against the production build)
npm run typecheck
npm run lint       # oxlint
npm run build      # static build in dist/
```

The first time, install the test browser with
`npx playwright install --with-deps chromium`. The end-to-end tests cover
desktop and mobile (Pixel 7), including backup, sync between two "devices" and
offline use. CI (`.github/workflows/ci.yml`) runs everything on every push.

`dist/` can be served from any static host or sub-path: the app uses hash
routing and relative URLs.

## Technical decisions

**React + Vite + TypeScript.** The deciding requirement is a Notion-like
editor. [BlockNote](https://www.blocknotejs.org/) (built on ProseMirror/Tiptap)
ships it ready-made: `/` menu, drag handle, floating formatting toolbar, nested
blocks, markdown shortcuts. It is React-first; in Svelte, Solid or Vue that
whole UI layer would have to be rebuilt on top of Tiptap. Vite produces a
static build, and the editor is loaded on demand, only on the day page.

**IndexedDB via Dexie for storage.** Compared with `localStorage` (~5 MB,
synchronous, strings only), IndexedDB offers hundreds of MB or more and is
asynchronous, transactional and indexed. Dexie adds a versioned schema,
compound indexes (`[date+createdAt]`) and reactive queries (`useLiveQuery`), so
views update themselves when data changes. On startup the app requests
`navigator.storage.persist()` so the browser doesn't evict data under storage
pressure. OPFS and SQLite-WASM were ruled out: heavier, and they add nothing
at this data volume.

**Data model.** Each entry is one row:

```ts
{ id, date: "YYYY-MM-DD", createdAt, updatedAt, content, text, html }
```

`content` is the BlockNote document (source of truth). `text` and `html` are
projections derived on every save: `text` feeds search and snippets, `html`
renders the full view without instantiating one editor per entry. Backups keep
only `content`; the projections are rebuilt on import.

**Local-calendar dates.** The day is a `YYYY-MM-DD` key computed in the local
time zone, never in UTC, so an entry written at 11 pm doesn't land on the next
day.

**Search.** In memory over `text`, normalized (NFD, diacritics stripped,
lowercase), requiring every term to appear. For a personal journal (thousands
of entries) this answers instantly and needs no separate index to maintain.

**Folder sync and deletions.** The File System Access API grants read/write
access to a folder the user picks, with no server. Whatever cloud service
already syncs that folder carries it between devices. Merging is per entry: the
copy with the most recent `updatedAt` wins. So that an old copy can't undo a
deletion, each deletion becomes a *tombstone* (`{ id, deletedAt }`) that is
synced as well; an entry only comes back if it is edited after being deleted.
The rules live in a pure function (`src/db/merge.ts`) with its own tests. Sync
rounds from several tabs are serialized with the Web Locks API. Firefox and
Safari don't offer this API yet; there the feature shows as unavailable and
manual backup still works.

**PWA.** A service worker (Workbox, via `vite-plugin-pwa`) precaches the app,
the editor and the Latin font, so everything works without a network from the
first visit on. Emoji data for other languages is downloaded only if used.
Updates apply on the next visit, never reloading the page while you type.

**Typography and theme.** [Literata](https://github.com/googlefonts/literata),
a serif designed for long-form reading on screens, with an optical size axis,
served locally (no external requests). The light and dark palettes use warm
paper and ink tones, with about 12:1 contrast for body text: high enough to
read comfortably, without the glare of pure black on pure white. The theme
follows the OS until you pick one with the button at the top.
