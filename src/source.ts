// The port a product reads identities through. A plugin answers it with the lists it holds (the
// Steam ids a save manifest names for one game, the shortcuts the client lists); a host's provider
// is a thin adapter that answers the same `IdentitySource`. The model stays pure: a source only
// gathers groups and hands them to `identitiesFrom`.

import {
  type GameIdentity,
  type GameRef,
  type IdentityGroup,
  identitiesFrom,
  refKey,
} from "./model";

/** Where a group of ids came from, for "where it came from" and for the order sources win in. */
export interface IdentityOrigin {
  /** A short name of the list, as the product shows it: `steam`, `shortcuts`, `saves manifest`. */
  readonly source: string;
  /** The license of the list's data, when it has one (`CC BY 4.0`); absent for the user's own. */
  readonly license?: string;
}

/** A group with the list it came from. */
export interface SourcedGroup extends IdentityGroup {
  readonly origin: IdentityOrigin;
}

/** An identity with the lists that named its refs, each list once, in the order given. */
export interface SourcedIdentity extends GameIdentity {
  readonly origins: readonly IdentityOrigin[];
}

/** The port: the identities of the refs asked, each ref in one, a ref no list names alone. */
export interface IdentitySource {
  identities(refs: readonly GameRef[]): Promise<readonly SourcedIdentity[]>;
}

// A ref no list names: an identity of its own, with no origin.
const alone = (ref: GameRef): SourcedIdentity => ({
  ...(identitiesFrom([{ refs: [ref] }])[0] as GameIdentity),
  origins: [],
});

const originKey = (origin: IdentityOrigin) => `${origin.source}\u0000${origin.license ?? ""}`;

function originsOf(identity: GameIdentity, groups: readonly SourcedGroup[]): IdentityOrigin[] {
  const keys = new Set(identity.refs.map(refKey));
  const found = new Map<string, IdentityOrigin>();
  for (const group of groups)
    if (group.refs.some((ref) => keys.has(refKey(ref))))
      found.set(originKey(group.origin), group.origin);
  return [...found.values()];
}

/**
 * A source over groups already in hand: what a plugin builds from the lists it reads, and what a
 * test or a simulator gives a product.
 */
export function sourceFromGroups(groups: readonly SourcedGroup[]): IdentitySource {
  const all = identitiesFrom(groups);
  const byRef = new Map<string, SourcedIdentity>();
  for (const identity of all) {
    const sourced = { ...identity, origins: originsOf(identity, groups) };
    for (const ref of identity.refs) byRef.set(refKey(ref), sourced);
  }
  return {
    async identities(refs) {
      const seen = new Map<string, SourcedIdentity>();
      for (const ref of refs) {
        const found = byRef.get(refKey(ref)) ?? alone(ref);
        seen.set(found.key, found);
      }
      return [...seen.values()];
    },
  };
}
