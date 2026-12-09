import { Color, ShaderMaterial, Vector2 } from "three";

/**
 * The ring of a progress circle: a faint track over the whole arc with a solid
 * fill over the first part of it, both drawn in one pass with flat ends.
 *
 * Lengths are layout pixels and angles are radians, measured clockwise from 12
 * o'clock. `uSize` is the panel's laid-out size, which turns the 0..1 UVs of
 * uikit's unit quad into pixel coordinates.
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
uniform vec3 uColor;
uniform float uOpacity;
uniform float uRadius;
uniform float uTrackWidth;
uniform float uTrackOpacity;
uniform float uFillWidth;
uniform float uRotation;
uniform float uSweep;
uniform float uFill;

varying vec2 vUv;

// How much of a pixel at angle theta (0..2PI from the arc's start) and
// distance len from the centre lies within the first sweep radians of the arc.
float arcCoverage(float theta, float sweep, float len, float aa) {
    if (sweep <= 0.0) return 0.0;
    if (sweep >= PI2 - 1e-4) return 1.0;
    // Angular distance from the middle of the arc, wrapped to -PI..PI, so both
    // ends are handled alike and the wrap falls in the gap.
    float fromMiddle = mod(theta - 0.5 * sweep + PI, PI2) - PI;
    float dist = (abs(fromMiddle) - 0.5 * sweep) * len;
    return clamp(0.5 - dist / aa, 0.0, 1.0);
}

float ringCoverage(float len, float width, float aa) {
    return clamp(0.5 - (abs(len - uRadius) - 0.5 * width) / aa, 0.0, 1.0);
}

void main() {
    #include <clipping_planes_fragment>

    // Pixel offset from the centre, y up.
    vec2 c = (vUv - 0.5) * uSize;
    float len = length(c);
    float aa = max(fwidth(len), 1e-4);
    float theta = mod(atan(c.x, c.y) - uRotation, PI2);

    float track = ringCoverage(len, uTrackWidth, aa) * arcCoverage(theta, uSweep, len, aa) * uTrackOpacity;
    float fill = ringCoverage(len, uFillWidth, aa) * arcCoverage(theta, uSweep * uFill, len, aa);

    // The fill sits over the track.
    float alpha = (fill + track * (1.0 - fill)) * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
}
`;

export class ArcMaterial extends ShaderMaterial {
    constructor() {
        super({
            vertexShader,
            fragmentShader,
            uniforms: {
                uSize: { value: new Vector2(1, 1) },
                uColor: { value: new Color("#ffffff") },
                uOpacity: { value: 1 },
                uRadius: { value: 0 },
                uTrackWidth: { value: 0 },
                uTrackOpacity: { value: 0 },
                uFillWidth: { value: 0 },
                uRotation: { value: 0 },
                uSweep: { value: Math.PI * 2 },
                uFill: { value: 0 }
            },
            transparent: true,
            depthWrite: false,
            // uikit clips scrolled and overflow-hidden content with clipping planes.
            clipping: true,
            toneMapped: false
        });
    }
}
