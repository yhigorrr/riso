export const VERT = `#version 300 es
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D plate0, plate1, plate2, plate3;
uniform int count, seed, textureMode, surface;
uniform float textureScale, mottle, overprint, spacing;
uniform float dpr, grain, chips, edge, bleed, contrast;
uniform vec4 density;
uniform vec3 palette[16];
uniform vec2 size;
// per element, 16 to a drum: screen px back to its paper px
uniform vec3 paperX[64], paperY[64];
uniform float coverageValues[64];
uniform int members[4];
out vec4 color;

float noise(int x, int y, int s) {
    uint n = uint(x ^ s) * 374761393u ^ uint(y) * 668265263u;
    n = (n ^ (n >> 13u)) * 1274126177u;
    return float(n ^ (n >> 16u)) / 4294967295.0;
}
float smoothNoise(vec2 p, int s) {
    vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f);
    int x = int(i.x), y = int(i.y);
    return mix(mix(noise(x, y, s), noise(x + 1, y, s), u.x),
               mix(noise(x, y + 1, s), noise(x + 1, y + 1, s), u.x), u.y);
}
// two octaves, as the filter's
float fractal(vec2 p, int s) {
    return (smoothNoise(p, s) + 0.5 * smoothNoise(p * 2.0, s + 7)) / 1.5;
}
bool chipped(vec2 p, int s) {
    if (chips <= 0.0) return false;
    ivec2 c = ivec2(floor(p / 13.0));
    if (noise(c.x, c.y, s + 940) >= chips) return false;
    vec2 centre = vec2(c) * 13.0 + 4.0 + vec2(noise(c.x, c.y, s + 941), noise(c.x, c.y, s + 942)) * 5.0;
    float r = 1.0 + noise(c.x, c.y, s + 943) * 2.3;
    vec2 d = p - centre;
    d.y /= 0.45 + noise(c.x, c.y, s + 944) * 0.5;
    return dot(d, d) < r * r * (0.55 + smoothNoise(p * 0.8, s + 945));
}
// which of a drum's elements a px belongs to: green over red, within a bleed
int member(sampler2D plate, vec2 at) {
    float r = bleed * 0.5 / dpr;
    vec2 taps[5] = vec2[5](vec2(0.0), vec2(r, 0.0), vec2(-r, 0.0), vec2(0.0, r), vec2(0.0, -r));
    for (int t = 0; t < 5; t++) {
        vec2 rg = texture(plate, (at + taps[t]) * dpr / size).rg;
        if (rg.r > 0.05) return int(floor(rg.g / rg.r * 15.0 + 0.5));
    }
    return 0;
}
// one plate's impression at a CSS px: displaced edge, then grain and chips
float cover(sampler2D plate, int i, vec2 at) {
    if (members[i] == 0 && surface == 0) return 0.0;
    int s = seed + i * 197;
    // a drum of one needs no lookup
    int j = i * 16 + (members[i] > 1 ? min(member(plate, at), members[i] - 1) : 0);
    vec3 h = vec3(at, 1.0);
    vec2 paper = vec2(dot(paperX[j], h), dot(paperY[j], h));
    // grain and edge in print px, even when stretched
    paper /= max(vec2(length(paperX[j].xy), length(paperY[j].xy)), vec2(0.001));
    if (surface == 1) paper = at;
    vec2 q = paper * dpr * vec2(edge, edge * 4.0 / 3.0);
    vec2 shift = (vec2(fractal(q, s + 54), fractal(q, s + 55)) - 0.5) * bleed / dpr;
    // the bleed turns with the edit
    mat2 undo = mat2(paperX[j].x, paperY[j].x, paperX[j].y, paperY[j].y);
    if (undo != mat2(1.0)) {
        mat2 forward = inverse(undo);
        shift = mat2(normalize(forward[0]), normalize(forward[1])) * shift;
    }
    float alpha = texture(plate, (at + shift) * dpr / size).r;
    alpha = clamp((alpha - 0.5) * contrast + 0.5, 0.0, 1.0);
    if (surface == 1) alpha = 1.0;
    vec2 p = paper * dpr / textureScale;
    if (alpha == 0.0 || chipped(p, s)) return 0.0;
    float cloud = smoothNoise(p / 25.0, s + 12);
    float fine = noise(int(floor(p.x)), int(floor(p.y)), s);
    float tone;
    if (textureMode == 0) {
        float f = (smoothNoise(p * 0.62, s + 12) + 0.5 * smoothNoise(p * 1.24, s + 19) + 0.25 * smoothNoise(p * 2.48, s + 26)) / 1.75;
        tone = clamp(f * grain * 4.5 + 1.0 - grain * 2.15, 0.0, 1.0);
    } else {
        if (fine < grain * 0.012) return 0.0;
        tone = 1.0 - grain * 0.35 * fine;
    }
    float coverage = (surface == 1 ? 1.0 : density[i] * coverageValues[j]) * tone * (1.0 - mottle * 0.5 * cloud);
    if (textureMode == 2) {
        float a = float(i == 0 ? 15 : i == 1 ? 75 : i == 2 ? 45 : 0) * 0.01745329252;
        vec2 screen = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / spacing;
        float radius = sqrt(coverage / 3.14159265);
        return alpha * clamp((radius - length(fract(screen) - 0.5)) * spacing + 0.5, 0.0, 1.0);
    }
    float base = 0.94 - overprint * 0.45;
    return alpha * (1.0 - (1.0 - coverage * base) * (1.0 - coverage * overprint));
}
void main() {
    vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
    if (surface == 1) { color = vec4(0.0, 0.0, 0.0, cover(plate0, 0, at)); return; }
    float c[4] = float[4](cover(plate0, 0, at), 0.0, 0.0, 0.0);
    if (count > 1) c[1] = cover(plate1, 1, at);
    if (count > 2) c[2] = cover(plate2, 2, at);
    if (count > 3) c[3] = cover(plate3, 3, at);
    // a weight per subset of plates, summing to one with paper
    float w[16];
    w[0] = 1.0;
    int n = 1;
    for (int i = 0; i < 4; i++) {
        if (i >= count) break;
        for (int j = 0; j < 8; j++) {
            if (j >= n) break;
            w[j + n] = w[j] * c[i];
            w[j] *= 1.0 - c[i];
        }
        n *= 2;
    }
    // paper is the page: transparent, premultiplied
    vec3 rgb = vec3(0.0);
    for (int m = 1; m < 16; m++) {
        if (m >= n) break;
        rgb += palette[m] * w[m];
    }
    color = vec4(rgb, 1.0 - w[0]);
}`;
