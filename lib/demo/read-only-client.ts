/**
 * Wraps a Supabase client so that, in read-only demo mode, every mutating
 * call throws before a request is made.
 *
 * Reads (`.select()`, and every filter/order/range method chained off it) are
 * untouched, so the whole app renders normally. Only the verbs that change
 * state are intercepted:
 *
 *   from(t).insert / update / upsert / delete
 *   rpc(...)                       — unless named in `allowedRpcs`
 *   storage.from(b).upload / update / remove / move / copy / createSignedUploadUrl
 *   auth.admin.*                   — user creation/deletion
 *
 * Why a proxy and not a lint rule: the write verbs are spread across dozens of
 * data modules and server actions. Wrapping at client construction means a
 * write added tomorrow is refused too, without anyone remembering to guard it.
 *
 * Deliberately free of imports, including the demo flag itself, so the test
 * suite (node --experimental-strip-types) can load it directly. The binding to
 * this app lives in ./read-only.ts.
 */

const BLOCKED_QUERY_METHODS = new Set(["insert", "update", "upsert", "delete"]);
const BLOCKED_STORAGE_METHODS = new Set([
  "upload",
  "uploadToSignedUrl",
  "update",
  "remove",
  "move",
  "copy",
  "createSignedUploadUrl",
  "emptyBucket",
  "deleteBucket",
]);

type Thrower = (detail: string) => never;

function blockMethods<T extends object>(
  target: T,
  blocked: Set<string>,
  label: string,
  raise: Thrower,
): T {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      const value = Reflect.get(obj, prop, receiver);
      if (typeof prop === "string" && blocked.has(prop)) {
        return () => raise(`${label}.${prop}`);
      }
      return typeof value === "function" ? value.bind(obj) : value;
    },
  });
}

export interface ReadOnlyOptions {
  /** RPC names that only read and may still be called. */
  allowedRpcs?: string[];
}

export function readOnlyClient<T extends object>(
  client: T,
  raise: Thrower,
  options: ReadOnlyOptions = {},
): T {
  const allowedRpcs = new Set(options.allowedRpcs ?? []);

  return new Proxy(client, {
    get(obj, prop, receiver) {
      const value = Reflect.get(obj, prop, receiver);

      if (prop === "from" && typeof value === "function") {
        return (...args: unknown[]) => {
          const builder = (value as (...a: unknown[]) => object).apply(obj, args);
          return blockMethods(
            builder,
            BLOCKED_QUERY_METHODS,
            `from(${String(args[0])})`,
            raise,
          );
        };
      }

      if (prop === "rpc" && typeof value === "function") {
        return (...args: unknown[]) => {
          const name = String(args[0]);
          if (!allowedRpcs.has(name)) raise(`rpc(${name})`);
          return (value as (...a: unknown[]) => unknown).apply(obj, args);
        };
      }

      // `schema()` returns another client-shaped object — wrap it too.
      if (prop === "schema" && typeof value === "function") {
        return (...args: unknown[]) =>
          readOnlyClient(
            (value as (...a: unknown[]) => object).apply(obj, args),
            raise,
            options,
          );
      }

      if (prop === "storage" && value && typeof value === "object") {
        return new Proxy(value as object, {
          get(storage, sProp, sReceiver) {
            const sValue = Reflect.get(storage, sProp, sReceiver);
            if (sProp === "from" && typeof sValue === "function") {
              return (...args: unknown[]) =>
                blockMethods(
                  (sValue as (...a: unknown[]) => object).apply(storage, args),
                  BLOCKED_STORAGE_METHODS,
                  `storage.from(${String(args[0])})`,
                  raise,
                );
            }
            if (
              typeof sProp === "string" &&
              ["createBucket", "deleteBucket", "emptyBucket", "updateBucket"].includes(sProp)
            ) {
              return () => raise(`storage.${sProp}`);
            }
            return typeof sValue === "function" ? sValue.bind(storage) : sValue;
          },
        });
      }

      if (prop === "auth" && value && typeof value === "object") {
        return new Proxy(value as object, {
          get(auth, aProp, aReceiver) {
            const aValue = Reflect.get(auth, aProp, aReceiver);
            if (aProp === "admin" && aValue && typeof aValue === "object") {
              return new Proxy(aValue as object, {
                get(admin, adminProp) {
                  return () => raise(`auth.admin.${String(adminProp)}`);
                },
              });
            }
            return typeof aValue === "function" ? aValue.bind(auth) : aValue;
          },
        });
      }

      return typeof value === "function" ? value.bind(obj) : value;
    },
  });
}
