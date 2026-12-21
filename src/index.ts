/**
 * OGT Game Identity: which ids, in which stores, are the same game, and the port products read it
 * through. Data and functions only: no storage, network, clock, UI or registry.
 * @packageDocumentation
 */

export {
  type GameIdentity,
  type GameRef,
  type IdentityGroup,
  type IdentityIndex,
  identitiesFrom,
  identityIndex,
  refKey,
  steamIdsOf,
  steamRef,
} from "./model";
export {
  type IdentityOrigin,
  type IdentitySource,
  type SourcedGroup,
  type SourcedIdentity,
  sourceFromGroups,
} from "./source";
