/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable Turbopack for Windows compatibility
  experimental: {
    agentFeedback: true,
  },
  // Keep existing performance flags
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: false,
  // Turbopack disabled for Windows compatibility

  partialPrefetching: true,
  reactCompiler: false,

    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
