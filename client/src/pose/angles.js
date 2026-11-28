// angle at point b, made by points a-b-c (in degrees)
export function getAngle(a, b, c) {
  const rad =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let deg = Math.abs((rad * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
}

// how far the back leans from vertical (0 = perfectly upright)
export function getLean(shoulder, hip) {
  return Math.abs(
    (Math.atan2(shoulder.x - hip.x, hip.y - shoulder.y) * 180) / Math.PI,
  );
}