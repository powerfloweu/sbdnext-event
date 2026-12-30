/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep old invitation URLs useful until updated printable PDFs are available.
  async redirects() {
    return [
      { source: "/docs/SBD_Next_II_versenykiiras_HU.pdf", destination: "/versenykiiras", permanent: false },
      { source: "/docs/SBD_Next_II_versenykiiras_EN.pdf", destination: "/en/versenykiiras", permanent: false },
    ];
  },
}
export default nextConfig