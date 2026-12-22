/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Load PDF/DOCX generators from node_modules at runtime instead of bundling
  // them into the server build. Bundling @react-pdf/renderer pulls in a second
  // React copy whose element symbols don't match its reconciler, which throws
  // React error #31 on every PDF render. Externalizing fixes book + exports PDF.
  serverExternalPackages: ["@react-pdf/renderer", "docx"],
  // Read from disk at runtime by the PDF renderers, so the tracer can't see it.
  // pdfkit loads its built-in fonts (Helvetica, Times) by a "#standard-fonts/..."
  // require, which the tracer can't follow either; without them every PDF fails.
  outputFileTracingIncludes: {
    "/api/book/export": ["./lib/book/fonts/**", "./node_modules/pdfkit/js/standard-fonts/**"],
    "/api/export": ["./lib/book/fonts/**", "./node_modules/pdfkit/js/standard-fonts/**"],
  },
};

export default nextConfig;
