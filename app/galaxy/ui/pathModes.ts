// Shared path mode types and labels for Path-related UI components

export type PathMode =
  | 0 | 1 | 3 | 4 | 5 | 6
  | 8 | 10 | 11 | 12 | 15;

export const PATH_LABELS: Record<PathMode, string> = {
  0: 'Base',
  1: 'Spiral',
  3: 'Jets',
  4: 'Vortex',
  5: 'Crystal Weave',
  6: 'Chrono Streams',
  8: 'Lunar Halo Drift',
  10: 'Tidal Stream Bands',
  11: 'Pillar Glow Columns',
  12: 'Lagoon Mist Sheet',
  15: 'Ice Coma Bloom'
};
