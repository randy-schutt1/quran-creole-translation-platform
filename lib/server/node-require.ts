// lib/server/node-require.ts
//
// Load a package through the REAL Node module system, bypassing webpack's
// bundling and module shim.
//
// Why this exists: Next.js 15 vendors its own React 19 for the server bundle,
// so any `import "react"` / webpack-shimmed `createRequire` inside a route
// resolves to React 19. @react-pdf/renderer's reconciler is built against
// React 18's element symbol, so elements created with the vendored React throw
// React error #31 ("Objects are not valid as a React child") during render.
//
// `process.getBuiltinModule("node:module")` returns the genuine builtin (not
// webpack's shim), and creating a require rooted at the project cwd resolves
// `react` and `@react-pdf/renderer` to the single React 18 copy in
// node_modules — so the element symbols match and rendering works. These
// packages are listed in `serverExternalPackages` so the tracer ships them
// alongside the function.

import "server-only";
import { join } from "node:path";

let cachedRequire: NodeRequire | null = null;

export function nodeRequire<T = unknown>(id: string): T {
  if (!cachedRequire) {
    const mod = (
      process as unknown as { getBuiltinModule: (name: string) => typeof import("node:module") }
    ).getBuiltinModule("node:module");
    cachedRequire = mod.createRequire(join(process.cwd(), "index.js"));
  }
  return cachedRequire(id) as T;
}
