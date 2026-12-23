import type { NextConfig } from "next"

// set only for GitHub Pages, which serves static files under /<repo>
const basePath = process.env.PAGES_BASE_PATH

const nextConfig: NextConfig = basePath
  ? { output: "export", basePath, trailingSlash: true }
  : {}

export default nextConfig
