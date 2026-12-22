// lib/server/streamed.ts

// Vercel refuses a plain response over 4.5 MB, and the PDFs get past that; a
// streamed response has no such limit.
export function streamed(buf: Buffer): ReadableStream<Uint8Array> {
  const CHUNK = 256 * 1024;
  let offset = 0;
  return new ReadableStream({
    pull(controller) {
      if (offset >= buf.length) return controller.close();
      controller.enqueue(new Uint8Array(buf.subarray(offset, offset + CHUNK)));
      offset += CHUNK;
    },
  });
}
