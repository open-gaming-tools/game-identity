// The packed package, installed in an empty folder, as a consumer gets it from the registry.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const folder = mkdtempSync(join(tmpdir(), "game-identity-packed-"));
const installed = join(folder, "node_modules", "@open-gaming-tools", "game-identity");

const VALUES = [
  "identitiesFrom",
  "identityIndex",
  "refKey",
  "sourceFromGroups",
  "steamIdsOf",
  "steamRef",
];
const TYPES = [
  "GameIdentity",
  "GameRef",
  "IdentityGroup",
  "IdentityIndex",
  "IdentityOrigin",
  "IdentitySource",
  "SourcedGroup",
  "SourcedIdentity",
];

// The example of the readme, with nothing but the installed package.
const EXAMPLE = `
import { sourceFromGroups, steamRef } from "@open-gaming-tools/game-identity";

const source = sourceFromGroups([
  {
    origin: { source: "saves manifest" },
    title: "Hollow Knight",
    refs: [steamRef(367520), steamRef(598190)],
  },
]);
const [identity] = await source.identities([steamRef(598190)]);
console.log(JSON.stringify({ key: identity.key, origins: identity.origins }));
`;

const CONSUMER = `
import { type GameRef, type IdentitySource, identityIndex } from "@open-gaming-tools/game-identity";
import { sourceFromGroups, steamRef } from "@open-gaming-tools/game-identity";

const ref: GameRef = steamRef(620);
const source: IdentitySource = sourceFromGroups([{ origin: { source: "steam" }, refs: [ref] }]);
export const used = [source, identityIndex([]).same(ref, { store: "shortcut", id: "1" })];
`;

const node = (args: string[]) =>
  execFileSync("node", args, { cwd: folder, encoding: "utf8", stdio: "pipe" });

function exportedNames(declarations: string): string[] {
  const program = ts.createProgram([declarations], { noEmit: true });
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(declarations);
  const module = file && checker.getSymbolAtLocation(file);
  if (!module) throw new Error(`no module in ${declarations}`);
  return checker
    .getExportsOfModule(module)
    .map((symbol) => symbol.name)
    .sort();
}

function typeErrors(files: string[]): string[] {
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    lib: ["lib.es2022.d.ts"],
    types: [],
    strict: true,
    noEmit: true,
  });
  return ts
    .getPreEmitDiagnostics(program)
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}

let packed: string[] = [];

beforeAll(() => {
  const out = execFileSync(
    "npm",
    ["pack", "--json", "--ignore-scripts", "--pack-destination", folder],
    { cwd: root, encoding: "utf8" },
  );
  const [tarball] = JSON.parse(out) as { filename: string; files: { path: string }[] }[];
  if (!tarball) throw new Error("npm pack gave nothing");
  packed = tarball.files.map((f) => f.path).sort();
  mkdirSync(installed, { recursive: true });
  const archive = join(folder, tarball.filename);
  execFileSync("tar", ["-xzf", archive, "-C", installed, "--strip-components=1"]);
  writeFileSync(join(folder, "package.json"), '{ "type": "module" }\n');
}, 60_000);

afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("the packed package", () => {
  it("holds the builds and the docs, and no source or test", () => {
    const dist = ["cjs", "d.cts", "d.ts", "js"].map((x) => `dist/index.${x}`);
    const docs = ["CHANGELOG.md", "LICENSE", "README.md"];
    expect(packed).toEqual([...docs, ...dist, "package.json"].sort());
  });

  it("gives the same names to import and require, and no deep path", () => {
    const name = "@open-gaming-tools/game-identity";
    const imported = `console.log(JSON.stringify(Object.keys(await import("${name}")).sort()));`;
    const required = `console.log(JSON.stringify(Object.keys(require("${name}")).sort()));`;
    expect(JSON.parse(node(["--input-type=module", "-e", imported]))).toEqual(VALUES);
    expect(JSON.parse(node(["--input-type=commonjs", "-e", required]))).toEqual(VALUES);
    const deep = `require.resolve("@open-gaming-tools/game-identity/dist/index.js")`;
    expect(() => node(["--input-type=commonjs", "-e", deep])).toThrow();
  });

  it("declares the same names, with the types, in both declaration files", () => {
    for (const file of ["index.d.ts", "index.d.cts"]) {
      expect(exportedNames(join(installed, "dist", file))).toEqual([...VALUES, ...TYPES].sort());
    }
  });

  it("type-checks a consumer that imports or requires it", () => {
    writeFileSync(join(folder, "consumer.mts"), CONSUMER);
    writeFileSync(join(folder, "consumer.cts"), CONSUMER);
    expect(typeErrors([join(folder, "consumer.mts"), join(folder, "consumer.cts")])).toEqual([]);
  }, 30_000);

  it("gives the readme's example its answer", () => {
    writeFileSync(join(folder, "example.mjs"), EXAMPLE);
    expect(JSON.parse(node(["example.mjs"]))).toEqual({
      key: "steam:367520",
      origins: [{ source: "saves manifest" }],
    });
  });
});
