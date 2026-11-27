/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    turbopackGc: true,
    turbopackLazyDynamicImports: true,
    turbopackPluginRuntimeStrategy: "workerThreads",
    agentUpgrade: "latest",
    turbopackRustReactCompiler: true,
  },
  redirects: () => [
    { source: "/tech", destination: "/rider", permanent: false },
    { source: "/tech/iem", destination: "/rider", permanent: false },
  ],
  rewrites: () => [
    { source: "/rider", destination: "/rider/index.html" },
    { source: "/tech/no-iem", destination: "/tech/no-iem.html" },
  ],
};

module.exports = nextConfig;
