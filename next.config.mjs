/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Mobile LAN testing
  allowedDevOrigins: ['192.168.88.6', '192.168.88.8', '192.168.88.4', '192.168.88.7', '192.168.88.9'],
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
