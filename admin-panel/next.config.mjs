/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  experimental: {\n    turbopack: false,
    agentFeedback: true,
  },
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
