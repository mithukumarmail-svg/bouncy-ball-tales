// Circle vs AABB and Circle vs Line Segment (Slopes) collision helpers

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function resolveCircleRect(ball, rect) {
  const closestX = clamp(ball.x, rect.x, rect.x + rect.w);
  const closestY = clamp(ball.y, rect.y, rect.y + rect.h);
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= ball.radius * ball.radius) return null;

  const dist = Math.sqrt(distSq);
  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (dist > 0.0001) {
    nx = dx / dist;
    ny = dy / dist;
    overlap = ball.radius - dist;
  } else {
    // Center is inside rect; push out along shallowest axis
    const leftPen = ball.x - rect.x;
    const rightPen = rect.x + rect.w - ball.x;
    const topPen = ball.y - rect.y;
    const bottomPen = rect.y + rect.h - ball.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === topPen) { nx = 0; ny = -1; overlap = topPen + ball.radius; }
    else if (minPen === bottomPen) { nx = 0; ny = 1; overlap = bottomPen + ball.radius; }
    else if (minPen === leftPen) { nx = -1; ny = 0; overlap = leftPen + ball.radius; }
    else { nx = 1; ny = 0; overlap = rightPen + ball.radius; }
  }

  return { nx, ny, overlap };
}

// Resolve circle against a right-triangle slope:
// slope = { x, y, w, h, dir: 'up-right' | 'down-right' }
// 'up-right': floor goes from (x, y+h) to (x+w, y)
// 'down-right': floor goes from (x, y) to (x+w, y+h)
export function resolveCircleSlope(ball, slope) {
  // Quick AABB reject
  if (
    ball.x + ball.radius < slope.x ||
    ball.x - ball.radius > slope.x + slope.w ||
    ball.y + ball.radius < slope.y ||
    ball.y - ball.radius > slope.y + slope.h
  ) {
    return null;
  }

  const x1 = slope.x;
  const x2 = slope.x + slope.w;
  const y1 = slope.dir === 'up-right' ? slope.y + slope.h : slope.y;
  const y2 = slope.dir === 'up-right' ? slope.y : slope.y + slope.h;

  // Closest point on the diagonal segment (x1,y1)->(x2,y2)
  const segDx = x2 - x1;
  const segDy = y2 - y1;
  const segLenSq = segDx * segDx + segDy * segDy;
  const t = clamp(((ball.x - x1) * segDx + (ball.y - y1) * segDy) / segLenSq, 0, 1);
  const cx = x1 + t * segDx;
  const cy = y1 + t * segDy;

  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const distSq = dx * dx + dy * dy;

  if (distSq < ball.radius * ball.radius) {
    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      // Ensure normal points upward/outward from the slope surface
      let nx = dx / dist;
      let ny = dy / dist;
      // Check if ball center is actually below the line
      const lineYAtBallX = y1 + clamp((ball.x - x1) / (x2 - x1), 0, 1) * (y2 - y1);
      if (ball.y > lineYAtBallX) {
        // Push up along segment normal
        const len = Math.sqrt(segLenSq);
        nx = segDy / len;
        ny = -segDx / len;
        if (ny > 0) { nx = -nx; ny = -ny; }
        return { nx, ny, overlap: ball.radius + dist };
      }
      return { nx, ny, overlap: ball.radius - dist };
    }
  }

  // Also check bottom/side edges of the triangle block
  const bottomRect = { x: slope.x, y: slope.y + slope.h - 4, w: slope.w, h: 4 };
  return resolveCircleRect(ball, bottomRect);
}

export function circleIntersectsRect(cx, cy, r, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}
