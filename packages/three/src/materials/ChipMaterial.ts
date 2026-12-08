import { Color, ShaderMaterial, Vector2 } from "three";

/**
 * One shader for every Odyssey panel shape: solid fill, outline, diagonal hatch,
 * and the cut bottom-right corner.
 *
 * The React Native package fakes the cut corner by painting a rotated square in
 * the page colour over it. That only works on a flat page; in a 3D scene the
 * corner has to be genuinely absent, so it is cut in the fragment shader.
 *
 * All lengths are layout pixels. `uSize` is the panel's laid-out size, which
 * turns the 0..1 UVs of uikit's unit quad into pixel coordinates.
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
uniform float uFill;
uniform float uBorder;
uniform float uNotch;
uniform float uHatch;
uniform float uHatchPeriod;
uniform float uHatchWidth;

varying vec2 vUv;

void main() {
    #include <clipping_planes_fragment>

    // Pixel coordinates, origin bottom-left.
    vec2 p = vUv * uSize;

    // Signed distance to the outline, negative inside: a box with the
    // bottom-right corner cut off along a 45 degree line.
    vec2 q = abs(p - 0.5 * uSize) - 0.5 * uSize;
    float box = max(q.x, q.y);
    float cut = (uNotch - (uSize.x - p.x) - p.y) * 0.70710678;
    float dist = max(box, cut);

    float aa = max(fwidth(dist), 1e-4);
    float shape = clamp(-dist / aa, 0.0, 1.0);
    float interior = clamp(-(dist + uBorder) / aa, 0.0, 1.0);
    float border = uBorder > 0.0 ? shape * (1.0 - interior) : 0.0;

    // Diagonal stripes running bottom-left to top-right, parallel to the cut
    // corner. The phase is anchored so a full stripe ends exactly on the cut;
    // otherwise the cut slices a stripe lengthwise and leaves a sliver.
    float t = (p.x - p.y) * 0.70710678;
    float tCut = (uSize.x - uNotch) * 0.70710678;
    float f = mod(t - tCut + uHatchWidth, uHatchPeriod);
    float ta = max(fwidth(t), 1e-4);
    float stripe = smoothstep(0.0, ta, f) * (1.0 - smoothstep(uHatchWidth - ta, uHatchWidth, f));
    // Once stripes get close to one screen pixel wide they shimmer, which is very
    // visible in a headset. Fade to the average coverage instead.
    float coverage = uHatchWidth / uHatchPeriod;
    stripe = mix(stripe, coverage, clamp((ta / uHatchPeriod - 0.25) * 4.0, 0.0, 1.0));

    float alpha = shape * max(uFill, uHatch * stripe);
    alpha = max(alpha, border) * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
}
`;

export class ChipMaterial extends ShaderMaterial {
    constructor() {
        super({
            vertexShader,
            fragmentShader,
            uniforms: {
                uSize: { value: new Vector2(1, 1) },
                uColor: { value: new Color("#ffffff") },
                uOpacity: { value: 1 },
                uFill: { value: 1 },
                uBorder: { value: 0 },
                uNotch: { value: 0 },
                uHatch: { value: 0 },
                uHatchPeriod: { value: 11 },
                uHatchWidth: { value: 6.875 }
            },
            transparent: true,
            depthWrite: false,
            // uikit clips scrolled and overflow-hidden content with clipping planes.
            clipping: true,
            toneMapped: false
        });
    }
}
