/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    qualities: [75, 90],
  },
  async redirects() {
    return [{ source: "/prototype", destination: "/", permanent: true }];
  },
};

export default nextConfig;
