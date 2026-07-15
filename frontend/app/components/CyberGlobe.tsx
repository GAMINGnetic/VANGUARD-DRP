"use client";

export default function CyberGlobe({ activeCountry }: { activeCountry: string | null }) {
  return (
    <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none">
      
      {/* 3D Perspective Container */}
      <div className="relative w-[450px] h-[450px] [perspective:1000px]">
        
        {/* Aura Glow Layer */}
        <div className="absolute inset-0 bg-blue-600/20 blur-[100px] rounded-full animate-pulse z-0"></div>

        {/* The Globe Sphere */}
        <div className="relative w-full h-full rounded-full border-2 border-blue-500/40 shadow-[0_0_60px_rgba(59,130,246,0.5)] overflow-hidden animate-[spin_20s_linear_infinite] z-10">
          
          {/* 1. Base Shading */}
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(59,130,246,0.2),rgba(30,58,138,0.9))] z-10"></div>
          
          {/* 2. Country Silhouette Map */}
          <div className="absolute inset-0 rounded-full bg-[url('https://upload.wikimedia.org/wikipedia/commons/e/e0/World_map_blank_green.svg')] bg-[length:200%_100%] opacity-50 animate-[scroll_20s_linear_infinite] brightness-0 invert sepia hue-rotate-[200deg] saturate-[5]"></div>

          {/* 3. Grid Overlay (Expanded Density) */}
          {/* Vertical/Longitudinal */}
          <div className="absolute inset-0 rounded-full border border-blue-400/30 z-20"></div>
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateY(45deg)] z-20"></div>
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateY(90deg)] z-20"></div>
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateY(135deg)] z-20"></div>
          
          {/* Horizontal/Latitudinal */}
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateX(90deg)] z-20"></div>
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateX(45deg)] z-20"></div>
          <div className="absolute inset-0 rounded-full border border-blue-400/30 [transform:rotateX(-45deg)] z-20"></div>

          {/* 4. Blinking Lights (Increased Density) */}
          <div className="absolute top-[20%] left-[30%] w-3 h-3 bg-blue-400 rounded-full animate-ping z-30 shadow-[0_0_10px_#60a5fa]"></div>
          <div className="absolute top-[60%] left-[50%] w-3 h-3 bg-blue-400 rounded-full animate-ping delay-700 z-30 shadow-[0_0_10px_#60a5fa]"></div>
          <div className="absolute top-[40%] left-[70%] w-2 h-2 bg-white rounded-full animate-ping delay-300 z-30 shadow-[0_0_10px_#fff]"></div>
          <div className="absolute top-[80%] left-[20%] w-2 h-2 bg-blue-400 rounded-full animate-ping delay-1000 z-30 shadow-[0_0_10px_#60a5fa]"></div>
          <div className="absolute top-[35%] left-[20%] w-2 h-2 bg-blue-400 rounded-full animate-ping delay-[2000ms] z-30 shadow-[0_0_10px_#60a5fa]"></div>
          <div className="absolute top-[75%] left-[80%] w-2 h-2 bg-white rounded-full animate-ping delay-[2500ms] z-30 shadow-[0_0_10px_#fff]"></div>
        </div>
      </div>

      {/* Animation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scroll {
          from { background-position: 0% 0%; }
          to { background-position: -200% 0%; }
        }
      `}} />
    </div>
  );
}