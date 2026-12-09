// The globe surface: a faint fill on land, almost nothing on the sea, a grid of meridians and parallels,
// and a soft glow along the silhouette.
// The country borders are separate lines on top (GlobeBorders).
// The sphere's uv runs u = 0..1 from longitude -180 to 180 and v = 0..1 from the south pole to the north,
// the same layout as the land mask picture.
export const globeVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vRim;

  void main() {
    vUv = uv;
    vec3 viewNormal = normalize(normalMatrix * normal);
    // 0 where the surface faces the camera, 1 at the silhouette; clamped, because rounding can push it
    // a hair below 0, and pow() of a negative number gives NaN, which Bloom smears into a bright flash
    vRim = clamp(1.0 - abs(viewNormal.z), 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const globeFragment = /* glsl */ `
  uniform sampler2D uLand;
  uniform vec3 uColor;
  uniform float uLandFill;
  uniform float uSeaFill;
  uniform float uRimGlow;
  uniform float uGridStep;
  uniform float uGridGlow;

  varying vec2 vUv;
  varying float vRim;

  void main() {
    float land = texture2D(uLand, vUv).r;
    float rim = clamp(vRim, 0.0, 1.0);
    // a line every uGridStep degrees of longitude and latitude, one screen pixel wide at any distance
    vec2 degrees = vec2(vUv.x * 360.0, vUv.y * 180.0);
    vec2 width = max(fwidth(degrees), vec2(1e-4));
    vec2 near = abs(fract(degrees / uGridStep + 0.5) - 0.5) * uGridStep / width;
    float grid = 1.0 - min(min(near.x, near.y), 1.0);
    float glow = max(mix(uSeaFill, uLandFill, land), grid * uGridGlow) + rim * rim * rim * uRimGlow;
    if(glow < 0.004) discard;
    gl_FragColor = vec4(uColor * glow, glow);
  }
`;
