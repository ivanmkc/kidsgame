import type { Box } from "../manifest";

// Expand small details for fingers, then share the space between neighbors.
// Never move the artwork or its feedback ring. In dense scenes, give up
// padding before taking taps from the object beside it.
export function sceneTargets(boxes: {box: Box}[], scale: number, width: number, height: number) {
  const targets = boxes.map(({box}) => {
    const cx = (box.x + box.w / 2) * scale;
    const cy = (box.y + box.h / 2) * scale;
    const rawW = (box.w + 16) * scale;
    const rawH = (box.h + 16) * scale;
    const w = Math.min(width, Math.max(44, rawW));
    const h = Math.min(height, Math.max(44, rawH));
    const left = Math.max(0, Math.min(width - w, cx - w / 2));
    const top = Math.max(0, Math.min(height - h, cy - h / 2));
    return {cx, cy, rawW, rawH, left, top, right:left+w, bottom:top+h,
      minX:0, minY:0, maxX:width, maxY:height};
  });
  for (const [i, a] of targets.entries()) {
    for (const b of targets.slice(i + 1)) {
      const dx = Math.min(a.right - b.left, b.right - a.left);
      const dy = Math.min(a.bottom - b.top, b.bottom - a.top);
      if (dx <= 0 || dy <= 0) continue;
      if (dx < dy && a.cx !== b.cx || a.cy === b.cy) {
        const [l, r] = a.cx < b.cx ? [a, b] : [b, a];
        const edge = Math.max(l.cx, Math.min(r.cx, (l.right + r.left) / 2));
        l.right = l.maxX = edge;
        r.left = r.minX = edge;
        l.left = Math.max(l.minX, Math.min(l.left, edge - 44));
        r.right = Math.min(r.maxX, Math.max(r.right, edge + 44));
      } else {
        const [u, v] = a.cy < b.cy ? [a, b] : [b, a];
        const edge = Math.max(u.cy, Math.min(v.cy, (u.bottom + v.top) / 2));
        u.bottom = u.maxY = edge;
        v.top = v.minY = edge;
        u.top = Math.max(u.minY, Math.min(u.top, edge - 44));
        v.bottom = Math.min(v.maxY, Math.max(v.bottom, edge + 44));
      }
    }
  }
  return targets;
}
