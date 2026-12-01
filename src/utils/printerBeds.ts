import { PrinterBedConfig, PrinterBedPreset } from '../types';

export const PRINTER_BEDS: Record<PrinterBedPreset, PrinterBedConfig> = {
  bambu_x1: {
    id: 'bambu_x1',
    name: 'Bambu Lab X1-Carbon / P1S',
    widthMm: 256,
    depthMm: 256,
    heightMm: 256,
    bedType: 'fdm',
  },
  ender3: {
    id: 'ender3',
    name: 'Creality Ender 3 / V3 SE',
    widthMm: 220,
    depthMm: 220,
    heightMm: 250,
    bedType: 'fdm',
  },
  prusa_mk4: {
    id: 'prusa_mk4',
    name: 'Prusa MK4 / MK3S+',
    widthMm: 250,
    depthMm: 210,
    heightMm: 220,
    bedType: 'fdm',
  },
  elegoo_saturn: {
    id: 'elegoo_saturn',
    name: 'Elegoo Saturn 3 (Resin SLA)',
    widthMm: 219,
    depthMm: 123,
    heightMm: 250,
    bedType: 'sla',
  },
  custom: {
    id: 'custom',
    name: 'Custom Large Format Bed',
    widthMm: 350,
    depthMm: 350,
    heightMm: 400,
    bedType: 'fdm',
  },
};
