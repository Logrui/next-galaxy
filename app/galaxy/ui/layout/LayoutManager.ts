import { Panel } from '../base/Panel';
import type { LayoutConfig, Dock } from './types';

export class LayoutManager {
  private container: HTMLElement;
  private layouts = new Map<string, LayoutConfig>();
  private panels = new Map<string, Panel>();

  constructor(container: HTMLElement) {
    this.container = container;
  }

  registerPanel(id: string, panel: Panel, layout: LayoutConfig): void {
    this.panels.set(id, panel);
    this.layouts.set(id, layout);
    this.applyLayout(id);
  }

  updateLayout(id: string, layout: Partial<LayoutConfig>): void {
    const current = this.layouts.get(id);
    if (!current) return;
    this.layouts.set(id, { ...current, ...layout });
    this.applyLayout(id);
  }

  removePanel(id: string): void {
    this.panels.delete(id);
    this.layouts.delete(id);
  }

  relayout(): void {
    // Group by dock+stackGroup
    const groups = new Map<string, string[]>();
    for (const id of this.panels.keys()) {
      const layout = this.layouts.get(id);
      if (!layout) continue;
      const key = `${layout.dock}:${layout.stackGroup ?? 'default'}`;
      const list = groups.get(key) ?? [];
      list.push(id);
      groups.set(key, list);
    }

    // Sort each group by order, then apply stacking offsets
    for (const [_, ids] of groups.entries()) {
      ids.sort((a, b) => (this.layouts.get(a)?.order ?? 0) - (this.layouts.get(b)?.order ?? 0));
      const accumX = 0;
      let accumY = 0;
      for (const id of ids) {
        this.applyLayout(id, accumX, accumY);
        const gap = this.layouts.get(id)?.gap ?? 12;
        const dock = this.layouts.get(id)?.dock as Dock;
        const panel = this.panels.get(id);
        const el = panel?.getElement();
        const height = el && el.style.display !== 'none' ? el.getBoundingClientRect().height : 0;
        // We stack vertically for all current docks; can add horizontal later.
        // Use element height + gap to avoid overlaps.
        if (dock) {
          accumY += height + gap;
        }
      }
    }
  }

  private applyLayout(id: string, extraOffsetX = 0, extraOffsetY = 0): void {
    const panel = this.panels.get(id);
    const layout = this.layouts.get(id);
    if (!panel || !layout) return;

    const el = panel.getElement();
    el.style.position = 'fixed';
    if (layout.zIndex !== undefined) el.style.zIndex = String(layout.zIndex);
    if (layout.width !== undefined) el.style.width = typeof layout.width === 'number' ? `${layout.width}px` : String(layout.width);
    if (layout.minWidth !== undefined) el.style.minWidth = typeof layout.minWidth === 'number' ? `${layout.minWidth}px` : String(layout.minWidth);
    if (layout.maxWidth !== undefined) el.style.maxWidth = typeof layout.maxWidth === 'number' ? `${layout.maxWidth}px` : String(layout.maxWidth);
    if (layout.height !== undefined) el.style.height = typeof layout.height === 'number' ? `${layout.height}px` : String(layout.height);

    const ox = (layout.offsetX ?? 20) + extraOffsetX;
    const oy = (layout.offsetY ?? 20) + extraOffsetY;

    // Reset all positional anchors first
    el.style.top = '';
    el.style.left = '';
    el.style.right = '';
    el.style.bottom = '';

    switch (layout.dock) {
      case 'top-left':
        el.style.top = `${oy}px`;
        el.style.left = `${ox}px`;
        break;
      case 'top-right':
        el.style.top = `${oy}px`;
        el.style.right = `${ox}px`;
        break;
      case 'bottom-left':
        el.style.bottom = `${oy}px`;
        el.style.left = `${ox}px`;
        break;
      case 'bottom-right':
        el.style.bottom = `${oy}px`;
        el.style.right = `${ox}px`;
        break;
      case 'top-center':
        el.style.top = `${oy}px`;
        el.style.left = '50%';
        el.style.transform = 'translate(-50%, 0)';
        break;
      case 'bottom-center':
        el.style.bottom = `${oy}px`;
        el.style.left = '50%';
        el.style.transform = 'translate(-50%, 0)';
        break;
      case 'left-center':
        el.style.left = `${ox}px`;
        el.style.top = '50%';
        el.style.transform = 'translate(0, -50%)';
        break;
      case 'right-center':
        el.style.right = `${ox}px`;
        el.style.top = '50%';
        el.style.transform = 'translate(0, -50%)';
        break;
      case 'center':
        el.style.left = '50%';
        el.style.top = '50%';
        el.style.transform = 'translate(-50%, -50%)';
        break;
    }
  }
}
