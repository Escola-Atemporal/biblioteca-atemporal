/** @type {import("next").NextConfig} */
// Apply headers to the app and static routes. Avoid a restrictive CSP here until
// inline assets and third-party providers have been inventoried and tested.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const tokenHeaders = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Reset and invitation URLs contain one-time secrets; do not cache or leak them.
      { source: "/redefinir-senha/:token", headers: tokenHeaders },
      { source: "/convite/:token", headers: tokenHeaders },
    ];
  },
};
export default nextConfig;
