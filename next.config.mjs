/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Load PDF/DOCX generators from node_modules at runtime instead of bundling
  // them into the server build. Bundling @react-pdf/renderer pulls in a second
  // React copy whose element symbols don't match its reconciler, which throws
  // React error #31 on every PDF render. Externalizing fixes book + exports PDF.
  serverExternalPackages: ["@react-pdf/renderer", "docx"],
};

export default nextConfig;
