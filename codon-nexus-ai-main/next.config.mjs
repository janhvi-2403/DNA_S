/** @type {import('next').NextConfig} */
import next from 'next';

const nextConfig = {
  // This is the core fix for the three/examples/jsm module error.
  // It tells Next.js to explicitly compile the 'three' package, 
  // which resolves the path issues for PDBLoader and OrbitControls.
  transpilePackages: ['three'],

  // Any other Next.js configuration settings can be added here.
};

export default nextConfig;