import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Prevent Turbopack from accidentally picking C:\Users\Micky as workspace root
    // when multiple lockfiles exist. Keeps env + file-watching reliable.
    root: __dirname,
  },
};

export default nextConfig;
