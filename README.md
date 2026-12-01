# M-K — Seed 001

Reflect without possessing. Illuminate without directing.

M-K is a quiet, open-ended companion to S33D.

## Existing foundation

The intended Supabase project is `s33d-mk` and the existing `public.fragments` table
accepts anonymous public reads and inserts.

The first implementation is a dependency-free static page: no build step, account
system, or server process.

## Conceptual map

- **S33D** — the overall project.
- **M-K** — the reflective application.
- **Existing functionality**
  - Public fragments
  - Reflection engine
- **002 — The Living Systems Block** — A conceptual framework for examining interconnected systems through participation, reflection, and revision. Not yet implemented as a separate feature.
- **003 — The Reflection Engine** — A framework for observing submitted language and offering reflection without defining the contributor. Existing functionality is limited to local excerpt reflection and rule-based lexical observations.
- **004 — The Interactive Reflection System** — Stage A is implemented and verified: local repeated-word, repeated-phrase, and lexical contrast-marker observations. See [Building Block 004](docs/004-interactive-reflection-system.md). Future capabilities remain proposals.
- **Future concept** — [00II Temple](docs/00II-temple.md), an exploratory concept that is not part of existing functionality.

## Preview locally

Serve the repository with any static HTTP server:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Enable public Supabase sharing

Set the following attributes on the `<html>` element in `index.html`:

```html
<html lang="en" data-supabase-url="https://YOUR-PROJECT.supabase.co"
  data-supabase-anon-key="YOUR-ANON-KEY">
```

The app sends only `body` to `POST /rest/v1/fragments`. It uses the existing public
anonymous INSERT policy and does not request update or delete access.

Do not put a service-role key in this page. The Supabase anon/publishable key is
intended for browser use when RLS permits the needed operation.

## Boundaries

- The interface clearly labels the user's contribution, M-K's reflection, and
  intentionally retained fragments.
- Reflections are generated locally and are not represented as user-authored text.
- Retention is currently in-page only and lasts until the page is refreshed.
- Public sharing requires Supabase configuration and is never implied to be private.
- No registration, analytics, public editing, or deletion is introduced.
