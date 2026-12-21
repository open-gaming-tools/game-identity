// A game's identity: which ids, in which stores, are the same game. A game can have more than one
// Steam app id (a demo, a soundtrack bundle, an edition, a test branch the store lists apart) and a
// shortcut added by hand. Products that join play, saves, achievements or metadata by game read one
// identity from here, so the same ids make the same game in all of them. Pure data and functions:
// this file keeps no state, reads nothing and registers nothing; the groups come from the caller.

/** One id of a game in one store: `steam` (an app id), `shortcut` (a game added outside the
 *  store) or any other store's name. */
export interface GameRef {
  readonly store: string;
  readonly id: string;
}

/** The ids that are one game. `key` is the first of its refs in the order `refKey` sorts. */
export interface GameIdentity {
  readonly key: string;
  readonly refs: readonly GameRef[];
  /** The title the caller gave, when one did. */
  readonly title?: string;
}

/** A group of ids the caller knows are one game, as a source lists them. */
export interface IdentityGroup {
  readonly refs: readonly GameRef[];
  readonly title?: string;
}

/** Looks a ref up among identities. */
export interface IdentityIndex {
  /** The identity a ref belongs to; one of its own when no group named it. */
  of(ref: GameRef): GameIdentity;
  /** Whether two refs are the same game. */
  same(a: GameRef, b: GameRef): boolean;
}

/** A ref as one text: `store:id`. */
export const refKey = (ref: GameRef) => `${ref.store}:${ref.id}`;

/** A Steam app id as a ref. */
export const steamRef = (appId: number): GameRef => ({ store: "steam", id: String(appId) });

/** The Steam app ids of an identity, in its order. */
export const steamIdsOf = (identity: GameIdentity): number[] =>
  identity.refs.filter((ref) => ref.store === "steam").map((ref) => Number(ref.id));

const byKey = (a: GameRef, b: GameRef) => (refKey(a) < refKey(b) ? -1 : 1);

function identityOf(refs: readonly GameRef[], title?: string): GameIdentity {
  const sorted = [...new Map(refs.map((ref) => [refKey(ref), ref])).values()].sort(byKey);
  const first = sorted[0] as GameRef;
  return title === undefined
    ? { key: refKey(first), refs: sorted }
    : { key: refKey(first), refs: sorted, title };
}

// Union by key: each ref points to its group's root.
function rootOf(parent: Map<string, string>, key: string): string {
  let root = key;
  while (parent.get(root) !== root) root = parent.get(root) as string;
  return root;
}

function joined(groups: readonly IdentityGroup[]): Map<string, string> {
  const parent = new Map<string, string>();
  for (const group of groups) join(parent, group.refs.map(refKey));
  return parent;
}

function join(parent: Map<string, string>, keys: readonly string[]): void {
  for (const key of keys) if (!parent.has(key)) parent.set(key, key);
  const [first, ...rest] = keys;
  if (first === undefined) return;
  for (const key of rest) parent.set(rootOf(parent, key), rootOf(parent, first));
}

/**
 * The identities the groups give, groups that share a ref joined into one. A title comes from the
 * first group, in the order given, that has one.
 * @example
 * identitiesFrom([{ title: "Hollow Knight", refs: [steamRef(367520), steamRef(598190)] }]);
 * // [{ key: "steam:367520", refs: [...], title: "Hollow Knight" }]
 */
export function identitiesFrom(groups: readonly IdentityGroup[]): GameIdentity[] {
  const parent = joined(groups);
  const members = new Map<string, Member>();
  for (const group of groups) for (const ref of group.refs) add(members, parent, ref, group.title);
  return [...members.values()].map((m) => identityOf(m.refs, m.title));
}

interface Member {
  readonly refs: GameRef[];
  title?: string;
}

function add(
  members: Map<string, Member>,
  parent: Map<string, string>,
  ref: GameRef,
  title?: string,
) {
  const root = rootOf(parent, refKey(ref));
  const found = members.get(root) ?? { refs: [] };
  found.refs.push(ref);
  found.title ??= title;
  members.set(root, found);
}

/** A lookup over identities; a ref no identity names is a game of its own. */
export function identityIndex(identities: readonly GameIdentity[]): IdentityIndex {
  const byRef = new Map<string, GameIdentity>();
  for (const identity of identities)
    for (const ref of identity.refs) byRef.set(refKey(ref), identity);
  const of = (ref: GameRef) => byRef.get(refKey(ref)) ?? identityOf([ref]);
  return { of, same: (a, b) => of(a).key === of(b).key };
}
