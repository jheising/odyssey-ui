import { Color, ShaderMaterial, Vector2 } from "three";

/**
 * The screen overlay: darkened edges and a fine grid, like looking at an old
 * display through its glass.
 *
 * The React Native package draws these from two images, `vignette.png`
 * stretched over the screen and `grid.png` tiled across it. Here both are
 * computed from the same measurements instead, which keeps them sharp at any
 * distance and lets the grid fade out before its lines get small enough to
 * shimmer in a headset.
 *
 * Lengths are layout pixels. `uSize` is the panel's laid-out size.
 */
const vertexShader = /* glsl */ `
#include <common>
#include <clipping_planes_pars_vertex>

varying vec2 vUv;

void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
}
`;

const fragmentShader = /* glsl */ `
#include <common>
#include <clipping_planes_pars_fragment>

uniform vec2 uSize;
uniform float uOpacity;
uniform float uVignetteOpacity;
uniform vec3 uGridColor;
uniform float uGridOpacity;
uniform float uGridPeriod;
uniform float uGridLine;

varying vec2 vUv;

// vignette.png is 1200 x 780. Its darkness is strongest at the edges and gone
// 175 image pixels in, following a rounded rectangle.
const vec2 VIGNETTE_IMAGE = vec2(1200.0, 780.0);
const float VIGNETTE_REACH = 175.0;
const float VIGNETTE_EDGE_ALPHA = 97.0 / 255.0;

// Share of a pixel-wide footprint centred dist from a line's middle that the line covers.
float lineCoverage(float dist, float width, float footprint) {
    return max(0.0, min(0.5 * width, dist + 0.5 * footprint) - max(-0.5 * width, dist - 0.5 * footprint)) / footprint;
}

void main() {
    #include <clipping_planes_fragment>

    // Vignette, worked out in the image's own pixels so it stretches with the
    // panel exactly as the stretched image does.
    vec2 q = abs(vUv - 0.5) * VIGNETTE_IMAGE - (0.5 * VIGNETTE_IMAGE - VIGNETTE_REACH);
    float fromInner = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    float vignette = pow(clamp(fromInner / VIGNETTE_REACH, 0.0, 1.0), 1.7) * VIGNETTE_EDGE_ALPHA * uVignetteOpacity;

    // Grid: thin light lines both ways.
    vec2 p = vUv * uSize;
    vec2 footprint = max(fwidth(p), vec2(1e-4));
    vec2 fromLine = abs(mod(p + 0.5 * uGridPeriod, uGridPeriod) - 0.5 * uGridPeriod);
    float across = lineCoverage(fromLine.x, uGridLine, footprint.x);
    float down = lineCoverage(fromLine.y, uGridLine, footprint.y);
    float lines = 1.0 - (1.0 - across) * (1.0 - down);
    // Close to one screen pixel per cell the lines would shimmer; settle on their average instead.
    float average = 1.0 - pow(1.0 - uGridLine / uGridPeriod, 2.0);
    float tooFine = clamp((max(footprint.x, footprint.y) / uGridPeriod - 0.25) * 4.0, 0.0, 1.0);
    float grid = mix(lines, average, tooFine) * uGridOpacity;

    // The light grid sits over the black vignette.
    float alpha = grid + vignette * (1.0 - grid);
    if (alpha * uOpacity < 0.001) discard;

    // The two layers are folded into one colour and alpha, and the grid's share
    // of that colour has to be worked out in the space the framebuffer blends
    // in. Scaling before the colour is encoded would brighten the lines
    // wherever the vignette is, so the grid would stand out over light controls
    // near the edges and vanish over the same controls mid-screen.
    vec3 gridColor = linearToOutputTexel(vec4(uGridColor, 1.0)).rgb;
    gl_FragColor = vec4(gridColor * grid / max(alpha, 1e-4), alpha * uOpacity);
}
`;

export class OverlayMaterial extends ShaderMaterial {
    constructor() {
        super({
            vertexShader,
            fragmentShader,
            uniforms: {
                uSize: { value: new Vector2(1, 1) },
                uOpacity: { value: 1 },
                uVignetteOpacity: { value: 0.75 },
                uGridColor: { value: new Color("#e6e6e6") },
                uGridOpacity: { value: 0.05 },
                // grid.png is a 100 pixel tile with 15 lines each way, each about 0.65 pixels of solid colour.
                uGridPeriod: { value: 100 / 15 },
                uGridLine: { value: 0.65 }
            },
            transparent: true,
            depthWrite: false,
            // uikit clips scrolled and overflow-hidden content with clipping planes.
            clipping: true,
            toneMapped: false
        });
    }
}
