import {
  Color,
  DoubleSide,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  RGBADepthPacking,
  type WebGLProgramParametersWithUniforms,
} from "three";
import type { StrawTextures } from "./texture";

/** One texture repeat along a stem, in pile units: the length that keeps its texels square. */
const TEXTURE_SPAN = 0.4;

/**
 * The per-vertex `bend` attribute, the per-stem `flex` (an arch added while it falls, as a
 * fraction of its length) and the stem's proportions, from its instance matrix.
 */
const BEND_PARS = /* glsl */ `
attribute vec2 bend;
attribute float flex;
float stemLength() { return length( instanceMatrix[ 1 ].xyz ); }
float stemReach() { return stemLength() / length( instanceMatrix[ 0 ].xyz ); }
`;

/** Pushes each vertex sideways by its bend and flex, and tips the normal to follow the curve. */
function bendStem(shader: WebGLProgramParametersWithUniforms): void {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${BEND_PARS}`)
    .replace(
      "#include <begin_vertex>",
      /* glsl */ `#include <begin_vertex>
      transformed.x += ( bend.x + flex * ( 1.0 - 4.0 * position.y * position.y ) ) * stemReach();`,
    );
}

/**
 * Bends the straw's normals with it, and gives every stem its own stretch of the skin: the
 * texture runs at one scale however long the stem is, and each stem starts at a different
 * place on it, so no two read as copies.
 */
function skinStem(shader: WebGLProgramParametersWithUniforms): void {
  bendStem(shader);
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <beginnormal_vertex>",
      /* glsl */ `#include <beginnormal_vertex>
      objectNormal.y -= objectNormal.x * ( bend.y - 8.0 * flex * position.y ) * stemReach();`,
    )
    .replace(
      "#include <uv_vertex>",
      /* glsl */ `#include <uv_vertex>
      vec2 skin = vec2( 0.0, stemLength() / ${TEXTURE_SPAN.toFixed(2)}
        + fract( sin( dot( instanceMatrix[ 3 ].xyz, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ) );
      #ifdef USE_MAP
        vMapUv += skin;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv += skin;
      #endif`,
    );
}

export interface StemMaterials {
  material: MeshPhysicalMaterial;
  /** Casts the bent stem's shadow. The default depth material would shadow it straight. */
  depth: MeshDepthMaterial;
}

/**
 * The look of every straw. Dry straw is mostly matte with a waxy skin, so its light stretches
 * into streaks along the stem as it does on hair or brushed metal, and it has a faint soft
 * sheen where the fibres catch grazing light. The fibres give it a fine relief.
 */
export function createStemMaterials(textures: StrawTextures): StemMaterials {
  const material = new MeshPhysicalMaterial({
    map: textures.map,
    bumpMap: textures.bump,
    bumpScale: 1.4,
    roughness: 0.58,
    metalness: 0,
    anisotropy: 0.45,
    // U runs around the stem and V along it, so the streaks must run along V.
    anisotropyRotation: Math.PI / 2,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new Color(0xffd99a),
    side: DoubleSide,
  });
  material.onBeforeCompile = skinStem;
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = bendStem;
  return { material, depth };
}
