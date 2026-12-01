import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  // Accept up to 50MB for high-res images and 3D data payloads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Initialize Gemini AI SDK (server-side only)
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: !!apiKey,
      timestamp: new Date().toISOString(),
    });
  });

  // AI 2D-to-3D Reconstruction Endpoint
  app.post('/api/reconstruct-3d', async (req, res) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg', userPrompt = '' } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: 'Missing imageBase64 data in request body.' });
      }

      // Robustly clean base64 string or convert SVG data URL / URL-encoded data URI to base64
      let cleanBase64 = imageBase64;
      let finalMimeType = mimeType;

      if (typeof imageBase64 === 'string') {
        if (imageBase64.startsWith('data:image/svg+xml')) {
          if (imageBase64.includes(';base64,')) {
            cleanBase64 = imageBase64.split(';base64,')[1];
            finalMimeType = 'image/svg+xml';
          } else {
            const commaIndex = imageBase64.indexOf(',');
            const svgEncoded = commaIndex !== -1 ? imageBase64.substring(commaIndex + 1) : imageBase64;
            try {
              const svgString = decodeURIComponent(svgEncoded);
              cleanBase64 = Buffer.from(svgString, 'utf-8').toString('base64');
              finalMimeType = 'image/svg+xml';
            } catch (e) {
              cleanBase64 = Buffer.from(svgEncoded, 'utf-8').toString('base64');
              finalMimeType = 'image/svg+xml';
            }
          }
        } else if (imageBase64.includes(';base64,')) {
          const parts = imageBase64.split(';base64,');
          cleanBase64 = parts[1];
          const mimeMatch = parts[0].match(/data:([^;]+)/);
          if (mimeMatch) {
            finalMimeType = mimeMatch[1];
          }
        } else if (imageBase64.startsWith('data:')) {
          const commaIndex = imageBase64.indexOf(',');
          if (commaIndex !== -1) {
            const header = imageBase64.substring(0, commaIndex);
            const dataPart = imageBase64.substring(commaIndex + 1);
            const mimeMatch = header.match(/data:([^;]+)/);
            if (mimeMatch) {
              finalMimeType = mimeMatch[1];
            }
            if (header.includes('base64')) {
              cleanBase64 = dataPart;
            } else {
              cleanBase64 = Buffer.from(decodeURIComponent(dataPart), 'utf-8').toString('base64');
            }
          }
        }
      }

      if (!ai) {
        // Fallback response with procedural parameters if no API key is provided
        return res.json({
          name: 'Procedural 3D Asset',
          category: 'organic',
          dimensionsMm: { width: 85, depth: 65, height: 110 },
          description: 'Reconstructed watertight 3D solid ready for 3D printing and compositing.',
          geometryType: 'volumetric_mesh',
          symmetry: 'bilateral',
          depthExtrusionFactor: 0.85,
          bevelRadiusMm: 2.5,
          material: {
            roughness: 0.45,
            metalness: 0.15,
            baseColor: '#d6a374',
            clearcoat: 0.2,
            normalStrength: 1.2,
          },
          printability: {
            isWatertight: true,
            recommendedOrientation: 'Z-up flat base',
            overhangRisk: 'low',
            minWallThicknessMm: 2.4,
            estimatedPrintTimeHours: 3.2,
            estimatedFilamentGrams: 42,
            recommendedInfillPercent: 18,
          },
          compositing: {
            keyLightRatio: 1.4,
            rimLightIntensity: 0.9,
            depthFogDensity: 0.015,
            recommendedLut: 'Filmic Neutral',
          },
          analysisNotes: 'Extracted high-density volumetric contour with flat 3D printable base plate.',
        });
      }

      const promptText = `You are a world-class 3D Computer Graphics, Photogrammetry, and Additive Manufacturing (3D Printing) Engineer in Blender.
Analyze this 2D photograph and compute the exact geometric spatial profile for 3D reconstruction, watertight 3D printing, and high-fidelity rendering compositing.

User instructions: ${userPrompt || 'Analyze silhouette, volumetric relief, surface curvature, symmetry, and 3D printing requirements.'}

Return a valid JSON object matching the requested schema:
- name: descriptive short 3D model name (e.g. "Ceramic Fluted Amphora", "Neo-Industrial Drone Thruster", "Marble Philosopher Bust")
- category: one of ["mechanical", "organic", "ornamental", "sculptural", "architectural", "industrial"]
- dimensionsMm: realistic physical bounding box { width, depth, height } in millimeters (e.g. width: 80, depth: 70, height: 120)
- description: concise technical 3D breakdown
- geometryType: best reconstruction method: "volumetric_mesh" (full solid), "revolved_lathe" (radial/cylindrical symmetry), "sculpted_relief" (front detail with solid backing)
- symmetry: "radial", "bilateral", "planar", or "asymmetrical"
- depthExtrusionFactor: estimated Z/X depth ratio relative to width (typically 0.35 to 1.2)
- bevelRadiusMm: recommended edge chamfer/bevel in mm
- material: PBR values:
  - roughness: float 0.0 to 1.0
  - metalness: float 0.0 to 1.0
  - baseColor: primary hex code like "#b87333" or "#e2ded9"
  - clearcoat: float 0.0 to 1.0
  - normalStrength: float 0.5 to 2.5
- printability: 3D printing audit:
  - isWatertight: boolean (true for printable solid)
  - recommendedOrientation: advice (e.g. "Place flat base on build plate, orient Z-up")
  - overhangRisk: "none", "low", "medium", or "high"
  - minWallThicknessMm: minimum recommended wall thickness (e.g. 2.0 to 3.5 mm)
  - estimatedPrintTimeHours: estimated FDM print time in hours at 0.2mm layer height (e.g. 2.5 to 8.0)
  - estimatedFilamentGrams: estimated PLA/PETG filament weight in grams
  - recommendedInfillPercent: integer 10 to 100
- compositing: Blender render pass parameters:
  - keyLightRatio: float 1.0 to 2.0
  - rimLightIntensity: float 0.4 to 1.5
  - depthFogDensity: float 0.005 to 0.04
  - recommendedLut: string like "Filmic High Contrast" or "ACES Neutral"
- analysisNotes: 2-3 sentences explaining curvature, depth layers, and asset integration tips`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: finalMimeType,
                data: cleanBase64,
              },
            },
            {
              text: promptText,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              dimensionsMm: {
                type: Type.OBJECT,
                properties: {
                  width: { type: Type.NUMBER },
                  depth: { type: Type.NUMBER },
                  height: { type: Type.NUMBER },
                },
                required: ['width', 'depth', 'height'],
              },
              description: { type: Type.STRING },
              geometryType: { type: Type.STRING },
              symmetry: { type: Type.STRING },
              depthExtrusionFactor: { type: Type.NUMBER },
              bevelRadiusMm: { type: Type.NUMBER },
              material: {
                type: Type.OBJECT,
                properties: {
                  roughness: { type: Type.NUMBER },
                  metalness: { type: Type.NUMBER },
                  baseColor: { type: Type.STRING },
                  clearcoat: { type: Type.NUMBER },
                  normalStrength: { type: Type.NUMBER },
                },
                required: ['roughness', 'metalness', 'baseColor'],
              },
              printability: {
                type: Type.OBJECT,
                properties: {
                  isWatertight: { type: Type.BOOLEAN },
                  recommendedOrientation: { type: Type.STRING },
                  overhangRisk: { type: Type.STRING },
                  minWallThicknessMm: { type: Type.NUMBER },
                  estimatedPrintTimeHours: { type: Type.NUMBER },
                  estimatedFilamentGrams: { type: Type.NUMBER },
                  recommendedInfillPercent: { type: Type.INTEGER },
                },
                required: ['isWatertight', 'recommendedOrientation', 'minWallThicknessMm', 'estimatedPrintTimeHours', 'estimatedFilamentGrams'],
              },
              compositing: {
                type: Type.OBJECT,
                properties: {
                  keyLightRatio: { type: Type.NUMBER },
                  rimLightIntensity: { type: Type.NUMBER },
                  depthFogDensity: { type: Type.NUMBER },
                  recommendedLut: { type: Type.STRING },
                },
              },
              analysisNotes: { type: Type.STRING },
            },
            required: ['name', 'category', 'dimensionsMm', 'description', 'geometryType', 'depthExtrusionFactor', 'material', 'printability'],
          },
        },
      });

      const parsedData = JSON.parse(response.text || '{}');
      res.json(parsedData);
    } catch (err: any) {
      console.error('Error during 3D reconstruction analysis:', err);
      res.status(500).json({
        error: 'Failed to reconstruct 3D analysis from image.',
        details: err?.message || String(err),
      });
    }
  });

  // Vite dev middleware or production static files
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Blender 3D AI Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
