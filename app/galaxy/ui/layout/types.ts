export type Dock =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'bottom-center'
  | 'left-center'
  | 'right-center'
  | 'center';

export interface LayoutConfig {
  dock: Dock;
  offsetX?: number; // px
  offsetY?: number; // px
  gap?: number; // px, used when stacking
  width?: number | string;
  minWidth?: number | string;
  maxWidth?: number | string;
  height?: number | string;
  zIndex?: number;
  order?: number; // stacking order within a group
  stackGroup?: string; // panels with same dock and stackGroup will stack together
}
