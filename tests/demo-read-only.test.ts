import test from "node:test";
import assert from "node:assert/strict";
import { readOnlyClient } from "../lib/demo/read-only-client.ts";
import { DemoReadOnlyError, refuseDemoWrite } from "../lib/demo/mode.ts";

function raise(detail: string): never {
  throw new Error(`blocked: ${detail}`);
}

/** Minimal stand-in shaped like the parts of the Supabase client we wrap. */
function fakeClient() {
  const calls: string[] = [];
  const record = (name: string) => () => {
    calls.push(name);
    return name === "select" ? { eq: () => "rows" } : name;
  };
  return {
    calls,
    client: {
      from: () => ({
        select: record("select"),
        insert: record("insert"),
        update: record("update"),
        upsert: record("upsert"),
        delete: record("delete"),
      }),
      rpc: (name: string) => `ran ${name}`,
      storage: { from: () => ({ upload: record("upload"), download: record("download") }) },
      auth: {
        getUser: async () => ({ data: { user: null } }),
        admin: { deleteUser: record("deleteUser") },
      },
    },
  };
}

test("reads pass through untouched", () => {
  const { client, calls } = fakeClient();
  const ro = readOnlyClient(client, raise) as never as {
    from: () => { select: () => { eq: () => string } };
  };
  assert.equal(ro.from().select().eq(), "rows");
  assert.deepEqual(calls, ["select"]);
});

test("every write verb throws without reaching the client", () => {
  const { client, calls } = fakeClient();
  const ro = readOnlyClient(client, raise) as never as {
    from: () => Record<string, () => unknown>;
  };
  for (const verb of ["insert", "update", "upsert", "delete"]) {
    assert.throws(() => ro.from()[verb](), /blocked: from\(/, `${verb} should be refused`);
  }
  assert.deepEqual(calls, [], "no write reached the underlying client");
});

test("rpc is refused unless explicitly allowed", () => {
  const { client } = fakeClient();
  const strict = readOnlyClient(client, raise) as never as { rpc: (n: string) => unknown };
  assert.throws(() => strict.rpc("anything"), /blocked: rpc\(anything\)/);

  const permissive = readOnlyClient(client, raise, {
    allowedRpcs: ["read_only_helper"],
  }) as never as { rpc: (n: string) => unknown };
  assert.equal(permissive.rpc("read_only_helper"), "ran read_only_helper");
  assert.throws(() => permissive.rpc("something_else"), /blocked/);
});

test("storage uploads are refused, downloads are not", () => {
  const { client, calls } = fakeClient();
  const ro = readOnlyClient(client, raise) as never as {
    storage: { from: () => Record<string, () => unknown> };
  };
  assert.throws(() => ro.storage.from().upload(), /blocked: storage/);
  assert.equal(ro.storage.from().download(), "download");
  assert.deepEqual(calls, ["download"]);
});

test("the auth admin API is refused", () => {
  const { client } = fakeClient();
  const ro = readOnlyClient(client, raise) as never as {
    auth: { admin: Record<string, () => unknown> };
  };
  assert.throws(() => ro.auth.admin.deleteUser(), /blocked: auth\.admin\.deleteUser/);
});

test("ordinary auth calls still work", async () => {
  const { client } = fakeClient();
  const ro = readOnlyClient(client, raise) as never as {
    auth: { getUser: () => Promise<unknown> };
  };
  assert.deepEqual(await ro.auth.getUser(), { data: { user: null } });
});

test("refuseDemoWrite names what was refused", () => {
  assert.throws(
    () => refuseDemoWrite("requires one of: reviewer, translator"),
    (err: unknown) =>
      err instanceof DemoReadOnlyError &&
      /read-only demo/i.test((err as Error).message) &&
      /reviewer, translator/.test((err as Error).message),
  );
});
