/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  // Types are checked by `bun check` (see the `ts` script), not by `next build`.
  typescript: { ignoreBuildErrors: true },
  experimental: {
    agentUpgrade: "latest",
    typedEnv: true,
    strictRouteTypes: true,
    inlineCss: true,
    useLightningcss: true,
    turbopackPluginRuntimeStrategy: "workerThreads",
    turbopackRustReactCompiler: true,
    turbopackSeedCacheFromWorktree: true,
    turbopackLazyDynamicImports: true,
    turbopackLazyDynamicImportsSSR: true,
    turbopackCjsScopeHoisting: true,
    turbopackCjsTreeShaking: true,
    turbopackCrossModuleConstants: true,
    turbopackModuleFragments: true,
    turbopackMangleViaMaterializedNamespaceObject: true,
    turbopackServerSideNestedAsyncChunking: true,
    turbopackChunking: { generateComponentChunks: true },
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
