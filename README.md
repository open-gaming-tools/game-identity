# @open-gaming-tools/game-identity

[![CI](https://github.com/open-gaming-tools/game-identity/actions/workflows/ci.yml/badge.svg)](https://github.com/open-gaming-tools/game-identity/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@open-gaming-tools/game-identity?logo=npm&color=cb3837)](https://www.npmjs.com/package/@open-gaming-tools/game-identity)

Which ids, in which stores, are the same game: a demo, an edition, a soundtrack bundle the store lists
apart, a shortcut added by hand. Products that join play, saves, achievements or metadata by game read
one identity from here, so the same ids make the same game in all of them.

Data and functions only. The package reads no storage, network or clock, keeps no state and registers
nothing: the groups of ids come from the caller.

## Install

```bash
pnpm add @open-gaming-tools/game-identity
```

No runtime dependencies. ESM and CJS builds, each with its type declarations, targeting ES2020 with
no platform API, so it works the same in Node, a browser or an embedded web view.

## Quick start

```ts
import { sourceFromGroups, steamRef } from "@open-gaming-tools/game-identity";

const source = sourceFromGroups([
  { origin: { source: "saves manifest" }, title: "Hollow Knight", refs: [steamRef(367520), steamRef(598190)] },
]);
const [identity] = await source.identities([steamRef(598190)]);
// identity.key === "steam:367520", identity.origins: [{ source: "saves manifest" }]
```

## What it has

- **The model:** `GameRef` (a store and an id), `GameIdentity`, `identitiesFrom` (joins the groups
  that share an id), `identityIndex` (`of`, `same`), `refKey`, `steamRef`, `steamIdsOf`.
- **The port:** `IdentitySource`, which a product reads identities through. A plugin answers it with
  the lists it holds; a host's provider is a thin adapter that answers the same port. Each identity
  says which lists named it (`origins`, with the license of the list's data when it has one).
- **A source over groups in hand:** `sourceFromGroups`, for a plugin that already read its lists, a
  test or a simulator.

A ref's store is any name: `steam` for an app id, `shortcut` for a game added outside the store, or
another store's own name. The key of an identity is its first ref in the order `refKey` sorts, so
the same groups give the same keys wherever they are joined.

## Limits

- The groups are the caller's: the package never decides on its own that two titles are the same
  game, and never reads a list itself.
- Joining is transitive: two groups that share one ref become one identity, with every ref of both.
- An identity keeps the first title given; titles are never compared or merged.

## What it is not

A catalog of fields, filters or sort keys (that is `@open-gaming-tools/game-criteria`), a reader of
the client or of save files (the products and `@open-gaming-tools/game-progress` read the lists), a
metadata source or a registry.

## Versions

The package is in `0.x`: a minor version may change the API, and the CHANGELOG says how. Bugs and
requests go to the [issues](https://github.com/open-gaming-tools/game-identity/issues).

## License

MIT.
