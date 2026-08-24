// lib/demo/read-only.ts
//
// Binds the read-only client wrapper to this app's demo flag.
//
// The wrapper itself lives in ./read-only-client.ts and imports nothing, so it
// can be tested directly by the node test runner.

import { IS_DEMO, DemoReadOnlyError } from "./mode";
import { readOnlyClient, type ReadOnlyOptions } from "./read-only-client";

function raise(detail: string): never {
  throw new DemoReadOnlyError(detail);
}

/** Returns `client` unchanged outside demo mode; read-only-wrapped inside it. */
export function guardWrites<T extends object>(client: T, options?: ReadOnlyOptions): T {
  return IS_DEMO ? readOnlyClient(client, raise, options) : client;
}
