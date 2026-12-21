import { describe, expect, it } from "vitest";
import { type GameRef, steamRef } from "../src/model";
import { type SourcedGroup, sourceFromGroups } from "../src/source";

const shortcut = (id: string): GameRef => ({ store: "shortcut", id });
const manifest = { source: "saves manifest", license: "CC BY 4.0" };
const client = { source: "shortcuts" };

const groups: SourcedGroup[] = [
  { origin: manifest, title: "Hollow Knight", refs: [steamRef(367520), steamRef(598190)] },
  { origin: client, refs: [shortcut("hk"), steamRef(367520)] },
  { origin: manifest, refs: [steamRef(10)] },
];

describe("a source over groups", () => {
  it("gives each ref's identity once, with the lists that named it", async () => {
    const source = sourceFromGroups(groups);
    const found = await source.identities([steamRef(598190), shortcut("hk")]);
    expect(found).toHaveLength(1);
    expect(found[0]?.title).toBe("Hollow Knight");
    expect(found[0]?.origins).toEqual([manifest, client]);
  });

  it("gives a ref no list names an identity of its own, with no origin", async () => {
    const found = await sourceFromGroups(groups).identities([steamRef(2)]);
    expect(found).toEqual([{ key: "steam:2", refs: [steamRef(2)], origins: [] }]);
  });

  it("keeps the order of the refs asked, one identity each", async () => {
    const found = await sourceFromGroups(groups).identities([
      steamRef(10),
      steamRef(367520),
      steamRef(10),
    ]);
    // The key is the first ref in the order `refKey` sorts: the shortcut here.
    expect(found.map((identity) => identity.key)).toEqual(["steam:10", "shortcut:hk"]);
  });
});
