// The symbols of the site, drawn from line segments so they don't depend on a font or a texture.
// Shared by the background field and the avatar's dissolve.
// glyphDistance(id, p): the distance to symbol id, p is -0.5..0.5 inside its cell;
// 0-3 are the quiet ones (. : + /), 4-7 the dense ones (x = * #).
export const glyphShapes = /* glsl */ `
  float glyphSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  }

  float glyphDistance(int id, vec2 p) {
    if (id == 0) return length(p - vec2(0.0, -0.2)) - 0.04; // .
    if (id == 1) return min(length(p - vec2(0.0, -0.2)), length(p - vec2(0.0, 0.2))) - 0.04; // :
    if (id == 2) return min(glyphSegment(p, vec2(-0.25, 0.0), vec2(0.25, 0.0)), glyphSegment(p, vec2(0.0, -0.25), vec2(0.0, 0.25))); // +
    if (id == 3) return glyphSegment(p, vec2(-0.2, -0.32), vec2(0.2, 0.32)); // /
    if (id == 4) return min(glyphSegment(p, vec2(-0.22, -0.25), vec2(0.22, 0.25)), glyphSegment(p, vec2(-0.22, 0.25), vec2(0.22, -0.25))); // x
    if (id == 5) return min(glyphSegment(p, vec2(-0.25, 0.12), vec2(0.25, 0.12)), glyphSegment(p, vec2(-0.25, -0.12), vec2(0.25, -0.12))); // =
    if (id == 6) return min( // *
      min(glyphSegment(p, vec2(-0.24, -0.16), vec2(0.24, 0.16)), glyphSegment(p, vec2(-0.24, 0.16), vec2(0.24, -0.16))),
      glyphSegment(p, vec2(0.0, -0.28), vec2(0.0, 0.28))
    );
    return min( // #
      min(glyphSegment(p, vec2(-0.28, 0.12), vec2(0.28, 0.12)), glyphSegment(p, vec2(-0.28, -0.12), vec2(0.28, -0.12))),
      min(glyphSegment(p, vec2(-0.1, -0.3), vec2(-0.1, 0.3)), glyphSegment(p, vec2(0.1, -0.3), vec2(0.1, 0.3)))
    );
  }
`;
