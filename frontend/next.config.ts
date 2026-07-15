import os from 'os';
import type { NextConfig } from 'next';

// Automatically fetch whatever IP your router gave you today
function getLocalIPs(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  
  for (const name of Object.keys(interfaces)) {
    const ifaces = interfaces[name];
    if (!ifaces) continue; // Safety check for TS
    
    for (const iface of ifaces) {
      // We only want the actual network IPv4 addresses, not the internal ones
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  
  return ips;
}

const nextConfig: NextConfig = {
  // Pass the dynamically detected IPs directly to Next.js
  allowedDevOrigins: getLocalIPs(),
};

export default nextConfig;