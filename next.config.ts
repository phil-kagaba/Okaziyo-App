import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Route handlers read/write the local SQLite DB and uploads folder.
  serverExternalPackages: ['bcryptjs'],
};

export default nextConfig;
