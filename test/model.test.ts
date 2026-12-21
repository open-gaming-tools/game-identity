import { describe, expect, it } from "vitest";
import {
  type GameRef,
  identitiesFrom,
  identityIndex,
  refKey,
  steamIdsOf,
  steamRef,
} from "../src/model";

const shortcut = (id: string): GameRef => ({ store: "shortcut", id });

describe("game identity", () => {
  it("writes a ref as one text and a Steam app id as a ref", () => {
    expect(refKey(steamRef(620))).toBe("steam:620");
    expect(steamRef(620)).toEqual({ store: "steam", id: "620" });
  });

  it("joins groups that share a ref, with the first title given", () => {
    const identities = identitiesFrom([
      { title: "Hollow Knight", refs: [steamRef(367520), steamRef(598190)] },
      { refs: [steamRef(916000), steamRef(598190)] },
      { title: "Other", refs: [steamRef(10)] },
    ]);
    expect(identities).toHaveLength(2);
    const [knight] = identities;
    expect(knight?.title).toBe("Hollow Knight");
    expect(knight?.key).toBe("steam:367520");
    expect(knight && steamIdsOf(knight)).toEqual([367520, 598190, 916000]);
  });

  it("keeps each ref once, in one order whatever the order given", () => {
    const a = identitiesFrom([{ refs: [steamRef(2), shortcut("x"), steamRef(2)] }]);
    const b = identitiesFrom([{ refs: [shortcut("x"), steamRef(2)] }]);
    expect(a).toEqual(b);
    expect(a[0]?.refs.map(refKey)).toEqual(["shortcut:x", "steam:2"]);
  });

  it("tells two refs apart or together, a ref no group names being a game of its own", () => {
    const index = identityIndex(identitiesFrom([{ refs: [steamRef(1), shortcut("one")] }]));
    expect(index.same(steamRef(1), shortcut("one"))).toBe(true);
    expect(index.same(steamRef(1), steamRef(2))).toBe(false);
    expect(index.of(steamRef(2))).toEqual({ key: "steam:2", refs: [steamRef(2)] });
  });

  it("leaves an empty group out", () => {
    expect(identitiesFrom([{ refs: [] }])).toEqual([]);
  });
});
