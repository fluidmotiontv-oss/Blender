import { PresetPhoto } from '../types';

/**
 * Creates high-contrast 2D photo presets with depth-friendly gradients
 * as SVG data URLs for instant photogrammetry testing.
 */
function createSvgDataUrl(svgContent: string): string {
  const encoded = encodeURIComponent(svgContent.trim());
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

export const PRESET_PHOTOS: PresetPhoto[] = [
  {
    id: 'marble_bust',
    title: 'Classical Philosopher Bust',
    category: 'Sculptural / Organic',
    description: 'Ancient Greco-Roman portrait bust with classical curly hair, strong brow, facial planes, and drapery pedestal.',
    recommendedType: 'volumetric_mesh',
    defaultMaterial: {
      roughness: 0.35,
      metalness: 0.05,
      baseColor: '#e8e2d5',
    },
    defaultDimensionsMm: {
      width: 75,
      depth: 65,
      height: 120,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="bustBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1f232b" />
            <stop offset="100%" stop-color="#0c0e12" />
          </radialGradient>
          <linearGradient id="marble" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="35%" stop-color="#ede7db" />
            <stop offset="70%" stop-color="#cfc7b7" />
            <stop offset="100%" stop-color="#9e9584" />
          </linearGradient>
          <linearGradient id="pedestalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ded8cb" />
            <stop offset="50%" stop-color="#b8b0a1" />
            <stop offset="100%" stop-color="#736b5d" />
          </linearGradient>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="15" stdDeviation="20" flood-color="#000" flood-opacity="0.6"/>
          </filter>
        </defs>
        <rect width="512" height="512" fill="url(#bustBg)" />
        <g filter="url(#shadow)">
          <!-- Pedestal -->
          <path d="M190 410 L322 410 L340 470 L172 470 Z" fill="url(#pedestalGrad)" />
          <path d="M210 370 L302 370 L318 412 L194 412 Z" fill="#b0a89a" />
          
          <!-- Shoulders & Torso -->
          <path d="M150 370 Q180 320 230 310 Q282 320 362 370 Q320 395 256 395 Q192 395 150 370 Z" fill="url(#marble)" />
          <!-- Drapery folds -->
          <path d="M180 345 Q230 365 290 345 Q245 375 180 345 Z" fill="#a8a092" opacity="0.8" />
          <path d="M210 330 Q256 355 310 330 Q270 360 210 330 Z" fill="#948d80" opacity="0.7" />

          <!-- Neck -->
          <path d="M232 260 L280 260 L288 320 L224 320 Z" fill="#cfc7b7" />
          <!-- Jaw & Head base -->
          <path d="M205 170 C190 230 220 280 256 280 C292 280 322 230 307 170 C315 110 200 110 205 170 Z" fill="url(#marble)" />

          <!-- Beard / Hair volume -->
          <path d="M210 210 Q225 275 256 275 Q287 275 302 210 Q275 255 256 255 Q237 255 210 210 Z" fill="#c4bcac" />
          <!-- Hair curls top -->
          <circle cx="215" cy="120" r="28" fill="#ded8cc" />
          <circle cx="256" cy="105" r="32" fill="#ede8dc" />
          <circle cx="297" cy="120" r="28" fill="#ded8cc" />
          <circle cx="195" cy="150" r="24" fill="#cfc7b7" />
          <circle cx="317" cy="150" r="24" fill="#cfc7b7" />

          <!-- Facial features: Brow, Nose, Eyes, Lips -->
          <path d="M232 170 Q256 160 280 170" stroke="#756d5e" stroke-width="4" fill="none" stroke-linecap="round" />
          <ellipse cx="236" cy="178" rx="8" ry="4" fill="#6e6658" />
          <ellipse cx="276" cy="178" rx="8" ry="4" fill="#6e6658" />
          <!-- Bridge of nose -->
          <path d="M256 168 L254 205 L263 207 L256 168" fill="#fcf9f2" />
          <path d="M248 205 Q256 212 264 205" fill="#756d5e" />
          <!-- Lips -->
          <path d="M246 226 Q256 232 266 226" stroke="#706859" stroke-width="3" fill="none" />
        </g>
      </svg>
    `),
  },
  {
    id: 'industrial_turbine',
    title: 'Neo-Industrial Drone Turbine',
    category: 'Mechanical / Hard Surface',
    description: 'Precision aerospace propulsion housing with aerodynamic stator blades, central intake cone, and outer mounting ring.',
    recommendedType: 'revolved_lathe',
    defaultMaterial: {
      roughness: 0.22,
      metalness: 0.88,
      baseColor: '#2b303c',
    },
    defaultDimensionsMm: {
      width: 90,
      depth: 90,
      height: 70,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="turbBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#141820" />
            <stop offset="100%" stop-color="#07090d" />
          </radialGradient>
          <radialGradient id="coneGrad" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#ff9500" />
            <stop offset="50%" stop-color="#c45d00" />
            <stop offset="100%" stop-color="#542500" />
          </radialGradient>
          <linearGradient id="blade" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#a0abbd" />
            <stop offset="50%" stop-color="#4d5766" />
            <stop offset="100%" stop-color="#1e232b" />
          </linearGradient>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#8a95a5" />
            <stop offset="30%" stop-color="#3c4452" />
            <stop offset="70%" stop-color="#212630" />
            <stop offset="100%" stop-color="#555f70" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" fill="url(#turbBg)" />
        <g transform="translate(256,256)">
          <!-- Outer Housing Bezel -->
          <circle r="220" fill="url(#ringGrad)" stroke="#11151c" stroke-width="12" />
          <circle r="195" fill="#14171f" stroke="#ff9500" stroke-width="3" stroke-dasharray="10 8" />
          <circle r="175" fill="#0d1017" />
          
          <!-- 12 Aerodynamic Impeller Blades -->
          <g id="blades">
            ${Array.from({ length: 12 })
              .map(
                (_, i) => `
                <g transform="rotate(${i * 30})">
                  <path d="M 0,-60 C 25,-100 45,-140 18,-172 C 0,-170 5,-120 -15,-60 Z" fill="url(#blade)" stroke="#1b2029" stroke-width="2" />
                </g>
              `
              )
              .join('')}
          </g>

          <!-- Inner Shroud -->
          <circle r="65" fill="#1e2430" stroke="#ffaa22" stroke-width="4" />
          <!-- Central Aerodynamic Nose Cone -->
          <circle r="46" fill="url(#coneGrad)" />
          <circle r="14" fill="#ffe2b3" opacity="0.7" />
          <!-- Bolt Flanges -->
          ${Array.from({ length: 6 })
            .map(
              (_, i) => `
              <circle cx="${Math.cos((i * Math.PI) / 3) * 208}" cy="${Math.sin((i * Math.PI) / 3) * 208}" r="7" fill="#10141a" stroke="#8b95a5" stroke-width="2" />
            `
            )
            .join('')}
        </g>
      </svg>
    `),
  },
  {
    id: 'minoan_amphora',
    title: 'Glazed Archaic Amphora Vase',
    category: 'Ceramic / Radial Lathe',
    description: 'Ceramic terracotta vase with fluted neck, dual curved handles, decorative spiral meander, and rounded reservoir.',
    recommendedType: 'revolved_lathe',
    defaultMaterial: {
      roughness: 0.55,
      metalness: 0.05,
      baseColor: '#b85d38',
    },
    defaultDimensionsMm: {
      width: 70,
      depth: 60,
      height: 115,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="amphBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#241e1b" />
            <stop offset="100%" stop-color="#0f0c0a" />
          </radialGradient>
          <linearGradient id="terracotta" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#733219" />
            <stop offset="30%" stop-color="#d66838" />
            <stop offset="60%" stop-color="#e88556" />
            <stop offset="100%" stop-color="#592410" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" fill="url(#amphBg)" />
        <g>
          <!-- Left Handle -->
          <path d="M 180 180 C 110 180 120 300 185 300 C 170 280 160 210 195 195 Z" fill="#99411f" stroke="#4a1a09" stroke-width="4" />
          <!-- Right Handle -->
          <path d="M 332 180 C 402 180 392 300 327 300 C 342 280 352 210 317 195 Z" fill="#99411f" stroke="#4a1a09" stroke-width="4" />

          <!-- Main Body -->
          <!-- Base foot -->
          <ellipse cx="256" cy="440" rx="60" ry="14" fill="#4a1c0d" />
          <!-- Lower body -->
          <path d="M 196 440 L 220 380 Q 256 390 292 380 L 316 440 Z" fill="#803417" />
          <!-- Belly -->
          <path d="M 180 230 C 130 300 180 380 256 380 C 332 380 382 300 332 230 Z" fill="url(#terracotta)" />
          <!-- Neck & Lip -->
          <path d="M 216 120 L 296 120 L 285 230 L 227 230 Z" fill="url(#terracotta)" />
          <ellipse cx="256" cy="120" rx="46" ry="12" fill="#e88556" stroke="#4a1a09" stroke-width="4" />
          <ellipse cx="256" cy="120" rx="34" ry="7" fill="#290e05" />

          <!-- Decorative Glaze Bands -->
          <path d="M 160 270 Q 256 295 352 270 L 356 290 Q 256 315 156 290 Z" fill="#1a1412" />
          <path d="M 175 320 Q 256 345 337 320 L 333 335 Q 256 358 179 335 Z" fill="#f5ce9f" />
        </g>
      </svg>
    `),
  },
  {
    id: 'cyber_grip',
    title: 'Cyberpunk Ergonomic Flight Grip',
    category: 'Industrial / Ergonomic',
    description: 'High-comfort dual-compound controller stick with palm rest, index trigger contour, and textured silicone grooves.',
    recommendedType: 'volumetric_mesh',
    defaultMaterial: {
      roughness: 0.4,
      metalness: 0.2,
      baseColor: '#1d222b',
    },
    defaultDimensionsMm: {
      width: 60,
      depth: 75,
      height: 130,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="gripBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#161b24" />
            <stop offset="100%" stop-color="#0a0c10" />
          </radialGradient>
          <linearGradient id="bodyPoly" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3d4654" />
            <stop offset="50%" stop-color="#232933" />
            <stop offset="100%" stop-color="#12151b" />
          </linearGradient>
          <linearGradient id="cyanGrip" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#00f2fe" />
            <stop offset="100%" stop-color="#4facfe" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" fill="url(#gripBg)" />
        <g transform="translate(40, 20)">
          <!-- Base mount flange -->
          <path d="M 150 420 L 290 420 L 320 460 L 120 460 Z" fill="#1b2029" stroke="#00f2fe" stroke-width="2" />
          
          <!-- Ergonomic Shaft with finger swells -->
          <path d="M 180 420 C 170 380 150 340 160 300 C 170 260 155 220 165 180 C 175 140 220 110 260 110 C 290 110 310 135 305 180 C 300 230 315 280 305 340 C 295 385 285 420 280 420 Z" fill="url(#bodyPoly)" stroke="#4d586b" stroke-width="4" />

          <!-- Front Finger Ribs (Textured Silicone) -->
          <g fill="#0f131a" stroke="#00f2fe" stroke-width="2">
            <rect x="155" y="210" width="35" height="12" rx="4" />
            <rect x="150" y="240" width="40" height="12" rx="4" />
            <rect x="152" y="270" width="42" height="12" rx="4" />
            <rect x="158" y="300" width="40" height="12" rx="4" />
            <rect x="165" y="330" width="36" height="12" rx="4" />
          </g>

          <!-- Top Thumb Rest & Hat Switch -->
          <ellipse cx="265" cy="120" rx="36" ry="22" fill="#2b323e" stroke="#ff0055" stroke-width="3" />
          <circle cx="265" cy="115" r="14" fill="#e82b59" />
          
          <!-- Status LED Strip -->
          <path d="M 285 220 L 280 340" stroke="#00f2fe" stroke-width="6" stroke-linecap="round" />
        </g>
      </svg>
    `),
  },
  {
    id: 'dragon_relic',
    title: 'Dragon Relic Medallion',
    category: 'Relief / Medallion',
    description: 'Detailed mythical dragon relief carved into an aged bronze ceremonial talisman with raised ornamental rim.',
    recommendedType: 'sculpted_relief',
    defaultMaterial: {
      roughness: 0.38,
      metalness: 0.75,
      baseColor: '#bfa15f',
    },
    defaultDimensionsMm: {
      width: 80,
      depth: 80,
      height: 18,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="relicBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1f1b14" />
            <stop offset="100%" stop-color="#0a0907" />
          </radialGradient>
          <radialGradient id="bronze" cx="45%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#ffe6a3" />
            <stop offset="40%" stop-color="#d4af37" />
            <stop offset="75%" stop-color="#8a691e" />
            <stop offset="100%" stop-color="#47340b" />
          </radialGradient>
        </defs>
        <rect width="512" height="512" fill="url(#relicBg)" />
        <g transform="translate(256,256)">
          <!-- Outer Bronze Disc -->
          <circle r="215" fill="url(#bronze)" stroke="#302409" stroke-width="10" />
          <circle r="185" fill="#3b2d10" stroke="#ffd97d" stroke-width="4" stroke-dasharray="14 10" />
          <circle r="160" fill="url(#bronze)" />

          <!-- Coiled Dragon Relief Silhouette -->
          <!-- Body S-curve -->
          <path d="M -70,-80 C -120,-10 -90,90 0,110 C 90,130 140,50 110,-40 C 90,-100 10,-120 -50,-110 C -10,-90 50,-80 60,-20 C 70,40 20,70 -30,60 C -70,50 -70,-20 -40,-60 Z" fill="#ffeec2" stroke="#4d3a12" stroke-width="4" />
          
          <!-- Dragon Head -->
          <path d="M -70,-80 L -120,-115 L -90,-85 L -130,-75 L -85,-65 L -60,-75 Z" fill="#fff5d9" stroke="#332406" stroke-width="3" />
          <!-- Horns & Spines -->
          <path d="M -50,-110 L -45,-140 L -30,-115 L -15,-145 L 0,-118 L 20,-140 L 35,-110" stroke="#ffd97d" stroke-width="5" fill="none" />
          <!-- Claws -->
          <path d="M 80,40 L 115,55 M 85,50 L 115,70 M 80,60 L 105,85" stroke="#ffeec2" stroke-width="4" stroke-linecap="round" />
          <!-- Eye jewel -->
          <circle cx="-85" cy="-88" r="5" fill="#e60000" stroke="#fff" stroke-width="1.5" />
        </g>
      </svg>
    `),
  },
  {
    id: 'stylized_mech',
    title: 'Stylized Mech Vanguard Unit',
    category: 'Game Asset / Character',
    description: 'Chiseled robotic mech head with angular visor, sensor antennea, hexagonal ear pods, and modular neck mount.',
    recommendedType: 'volumetric_mesh',
    defaultMaterial: {
      roughness: 0.3,
      metalness: 0.6,
      baseColor: '#e05338',
    },
    defaultDimensionsMm: {
      width: 70,
      depth: 65,
      height: 95,
    },
    dataUrl: createSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
        <defs>
          <radialGradient id="mechBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#18202b" />
            <stop offset="100%" stop-color="#080a0f" />
          </radialGradient>
          <linearGradient id="armorOrange" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff7b54" />
            <stop offset="50%" stop-color="#e0431b" />
            <stop offset="100%" stop-color="#8a2307" />
          </linearGradient>
          <linearGradient id="visorGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#00f7ff" />
            <stop offset="100%" stop-color="#0088ff" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" fill="url(#mechBg)" />
        <g transform="translate(256,240)">
          <!-- Neck & Collar Base -->
          <path d="M -70,140 L 70,140 L 95,190 L -95,190 Z" fill="#1b2029" stroke="#374151" stroke-width="4" />
          <rect x="-40" y="115" width="80" height="30" fill="#2d3748" />

          <!-- Antenna Mast -->
          <line x1="85" y1="-80" x2="135" y2="-170" stroke="#00f7ff" stroke-width="5" stroke-linecap="round" />
          <circle cx="135" cy="-170" r="7" fill="#00f7ff" />

          <!-- Main Head Silhouette (Angled Hexagonal Armor) -->
          <polygon points="0,-130 95,-70 110,35 60,115 -60,115 -110,35 -95,-70" fill="url(#armorOrange)" stroke="#4d1204" stroke-width="6" />

          <!-- Forehead Crest -->
          <polygon points="0,-125 45,-75 0,-50 -45,-75" fill="#f8fafc" stroke="#334155" stroke-width="3" />

          <!-- High-Tech Visor -->
          <polygon points="-75,-25 75,-25 60,25 -60,25" fill="url(#visorGlow)" stroke="#fff" stroke-width="2" />

          <!-- Cheek Air Intakes -->
          <polygon points="-80,45 -35,50 -40,85 -85,75" fill="#1e293b" />
          <polygon points="80,45 35,50 40,85 85,75" fill="#1e293b" />

          <!-- Chin Guard -->
          <polygon points="-30,90 30,90 20,125 -20,125" fill="#cbd5e1" stroke="#334155" stroke-width="3" />
        </g>
      </svg>
    `),
  },
];
