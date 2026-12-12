/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/prototype", destination: "/", permanent: true }];
  },
};

export default nextConfig;
