export enum TreeState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE'
}

export interface ParticleData {
  scatterPos: [number, number, number];
  treePos: [number, number, number];
  speed: number;
  phase: number;
  size: number;
  color: string;
}

export const THEME_COLORS = {
  deepBlue: '#1a2645',        // Dark background blue
  paleBlue: '#a5c5f0',        // Main tree color (Ice Blue)
  softPink: '#e080a0',        // Desaturated Rose
  palePink: '#ffdae6',        // Pale Pink for Ribbon
  silver: '#ffffff',          // Pure White/Silver
  accentBlue: '#4b7aff'       // Glow core
};