/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Mobile LAN testing
  allowedDevOrigins: [],
  experimental: {
    agentUpgrade: 'security',
    globalNotFound: true,
  },
  async rewrites() {
    return {
      afterFiles: [{source: '/:file([^/]*\\.[^/]*)', destination: '/en/404'}],
    };
  },
};

export default nextConfig;
