/**
 * Shared GPU-native seasonal shader controller for the entire 3D driving world.
 * Updating these 4 uniform objects once per frame updates terrain, roads, trees,
 * rooftops, rocks, plazas, and car bodywork smoothly at 60 FPS with zero React renders.
 */
export const SEASON_UNIFORMS = {
  uSnow: { value: 0 },
  uRain: { value: 0 },
  uSummer: { value: 0 },
  uTime: { value: 0 },
};

export function resetSeasonUniforms() {
  SEASON_UNIFORMS.uSnow.value = 0;
  SEASON_UNIFORMS.uRain.value = 0;
  SEASON_UNIFORMS.uSummer.value = 0;
  SEASON_UNIFORMS.uTime.value = 0;
}

const SEASON_VERT_DECL = `
varying vec3 vSeasonWorldPos;
varying vec3 vSeasonWorldNormal;
varying vec2 vSeasonUv;
`;

const SEASON_VERT_BODY = `
{
  vec4 seasonPos = vec4( transformed, 1.0 );
  vec3 seasonNorm = objectNormal;
  #ifdef USE_BATCHING
    seasonPos = batchingMatrix * seasonPos;
    seasonNorm = mat3( batchingMatrix ) * seasonNorm;
  #endif
  #ifdef USE_INSTANCING
    seasonPos = instanceMatrix * seasonPos;
    seasonNorm = mat3( instanceMatrix ) * seasonNorm;
  #endif
  vSeasonWorldPos = ( modelMatrix * seasonPos ).xyz;
  vSeasonWorldNormal = normalize( mat3( modelMatrix ) * seasonNorm );
  #ifdef USE_UV
    vSeasonUv = uv;
  #else
    vSeasonUv = vec2( 0.5, 0.5 );
  #endif
}
`;

const SEASON_FRAG_DECL = `
uniform float uSnow;
uniform float uRain;
uniform float uSummer;
uniform float uTime;
varying vec3 vSeasonWorldPos;
varying vec3 vSeasonWorldNormal;
varying vec2 vSeasonUv;

float sHash( vec2 p ) {
  return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453123 );
}

float sNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  float a = sHash( i );
  float b = sHash( i + vec2( 1.0, 0.0 ) );
  float c = sHash( i + vec2( 0.0, 1.0 ) );
  float d = sHash( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y );
}

float sFbm( vec2 p ) {
  float v = 0.0;
  float a = 0.5;
  for ( int i = 0; i < 3; i++ ) {
    v += a * sNoise( p );
    p *= 2.07;
    a *= 0.5;
  }
  return v;
}
`;

function buildColorSnippet(kind, snowStrength, wetStrength) {
  if (kind === "terrain") {
    return `
    float seasonMaskSnow = 0.0;
    float seasonMaskPuddle = 0.0;
    {
      float macroN = sFbm( vSeasonWorldPos.xz * 0.032 );
      float fineN = sFbm( vSeasonWorldPos.xz * 0.19 );
      float grassMask = 1.0 - smoothstep( 10.0, 19.0, vSeasonWorldPos.y );

      // Warm golden-olive dry meadow shift in Summer
      vec3 summerTint = diffuseColor.rgb * vec3( 1.16, 1.03, 0.72 );
      diffuseColor.rgb = mix( diffuseColor.rgb, summerTint, uSummer * grassMask * 0.55 );

      // Damp darkened earth & richer moss in Monsoon Rain
      diffuseColor.rgb *= mix( 1.0, 0.72, uRain * 0.65 );
      seasonMaskPuddle = uRain * smoothstep( 0.56, 0.74, macroN ) * smoothstep( 0.90, 0.99, vSeasonWorldNormal.y ) * grassMask;

      // Natural patchy drifting Winter snow blanketing terrain from peaks down to valleys
      float upSlope = smoothstep( 0.42, 0.88, vSeasonWorldNormal.y );
      float drift = macroN * 0.58 + fineN * 0.42;
      float targetCov = uSnow * ${snowStrength.toFixed(2)};
      seasonMaskSnow = smoothstep( 0.96 - targetCov * 1.15, 1.05 - targetCov * 0.85, drift * 0.75 + upSlope * 0.52 );
      seasonMaskSnow *= clamp( upSlope + 0.18, 0.0, 1.0 );

      // Soft powder linear albedo with cool blue-gray shadow nuance & micro-sparkle
      float spark = pow( max( sHash( floor( vSeasonWorldPos.xz * 26.0 ) ), 0.0001 ), 18.0 ) * 0.18;
      vec3 snowCol = mix( vec3( 0.68, 0.77, 0.90 ), vec3( 0.84, 0.89, 0.96 ), fineN * 0.6 + upSlope * 0.4 ) + spark;
      diffuseColor.rgb = mix( diffuseColor.rgb, snowCol, seasonMaskSnow );
    }
    `;
  }

  if (kind === "road") {
    return `
    float seasonMaskSnow = 0.0;
    float seasonMaskPuddle = 0.0;
    {
      float puddleN = sFbm( vSeasonWorldPos.xz * 0.14 );
      float microN = sNoise( vSeasonWorldPos.xz * 0.85 );
      float edgeDist = abs( vSeasonUv.x - 0.5 ) * 2.0; // 0 center, 1 shoulder

      // Realistic wet asphalt & standing puddle ribbons during Monsoon Rain
      diffuseColor.rgb *= mix( 1.0, 0.58, uRain * ${wetStrength.toFixed(2)} );
      seasonMaskPuddle = uRain * smoothstep( 0.44, 0.68, puddleN );

      // Winter road: crisp snow packed along shoulders & center crown, wet dark tire tracks kept clear
      float shoulderDrift = smoothstep( 0.52, 0.96, edgeDist + ( microN - 0.5 ) * 0.24 );
      float slushPatch = smoothstep( 0.62, 0.86, puddleN ) * ( 1.0 - smoothstep( 0.25, 0.48, abs( edgeDist - 0.48 ) ) ) * 0.42;
      float targetCov = uSnow * ${snowStrength.toFixed(2)};
      seasonMaskSnow = clamp( ( shoulderDrift * 0.92 + slushPatch * 0.55 ) * smoothstep( 0.08, 0.78, targetCov ), 0.0, 0.92 );

      vec3 snowCol = mix( vec3( 0.64, 0.71, 0.80 ), vec3( 0.82, 0.87, 0.94 ), shoulderDrift * 0.65 + microN * 0.35 );
      diffuseColor.rgb = mix( diffuseColor.rgb, snowCol, seasonMaskSnow );
    }
    `;
  }

  if (kind === "foliage") {
    return `
    float seasonMaskSnow = 0.0;
    float seasonMaskPuddle = 0.0;
    {
      float n = sFbm( vSeasonWorldPos.xz * 0.22 + vSeasonWorldPos.y * 0.35 );
      // Natural warm sunlit foliage warmth in Summer (no chartreuse clipping)
      vec3 sumCol = diffuseColor.rgb * vec3( 1.08, 1.03, 0.86 );
      diffuseColor.rgb = mix( diffuseColor.rgb, sumCol, uSummer * 0.42 );

      // Saturated wet green in Monsoon Rain
      diffuseColor.rgb *= mix( 1.0, 0.76, uRain * 0.58 );

      // Frosted snow-draped upper boughs & clusters in Winter (works gracefully on DoubleSide leaf cards too)
      vec3 faceNorm = gl_FrontFacing ? vSeasonWorldNormal : -vSeasonWorldNormal;
      float upFace = smoothstep( -0.05, 0.72, faceNorm.y );
      float canopyBias = smoothstep( 1.6, 5.2, vSeasonWorldPos.y ) * 0.32;
      float frostTip = smoothstep( 0.42, 0.84, n );
      float targetCov = uSnow * ${snowStrength.toFixed(2)};
      seasonMaskSnow = clamp( ( upFace * 0.82 + canopyBias * frostTip ) * smoothstep( 0.05, 0.85, targetCov ), 0.0, 0.92 );
      // Slightly darken undersides with cool evergreen tint during Winter
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.74, 0.83, 0.88 ), targetCov * 0.48 );
      vec3 snowCol = mix( vec3( 0.70, 0.79, 0.91 ), vec3( 0.87, 0.91, 0.97 ), n * 0.5 + upFace * 0.5 );
      diffuseColor.rgb = mix( diffuseColor.rgb, snowCol, seasonMaskSnow );
    }
    `;
  }

  if (kind === "car") {
    return `
    float seasonMaskSnow = 0.0;
    float seasonMaskPuddle = 0.0;
    {
      float upFace = smoothstep( 0.68, 0.94, vSeasonWorldNormal.y );
      float n = sNoise( vSeasonWorldPos.xz * 1.4 );
      seasonMaskPuddle = uRain * ${wetStrength.toFixed(2)};
      seasonMaskSnow = clamp( upFace * smoothstep( 0.25, 0.85, n ) * uSnow * ${snowStrength.toFixed(2)}, 0.0, 0.65 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.86, 0.94 ), seasonMaskSnow );
    }
    `;
  }

  // "architecture", "roof", "rock", "paver"
  return `
    float seasonMaskSnow = 0.0;
    float seasonMaskPuddle = 0.0;
    {
      float n = sFbm( vSeasonWorldPos.xz * 0.21 + vSeasonWorldPos.y * 0.1 );
      diffuseColor.rgb *= mix( 1.0, 0.76, uRain * ${wetStrength.toFixed(2)} );
      seasonMaskPuddle = uRain * smoothstep( 0.45, 0.72, n ) * smoothstep( 0.85, 0.98, vSeasonWorldNormal.y );

      float upFace = smoothstep( 0.46, 0.86, vSeasonWorldNormal.y );
      float drift = smoothstep( 0.16, 0.72, n );
      float targetCov = uSnow * ${snowStrength.toFixed(2)};
      seasonMaskSnow = clamp( upFace * ( 0.65 + drift * 0.55 ) * smoothstep( 0.06, 0.82, targetCov ), 0.0, 0.95 );
      vec3 snowCol = mix( vec3( 0.68, 0.76, 0.88 ), vec3( 0.85, 0.90, 0.96 ), n * 0.5 + upFace * 0.5 );
      diffuseColor.rgb = mix( diffuseColor.rgb, snowCol, seasonMaskSnow );
    }
  `;
}

function buildRoughnessSnippet(kind) {
  if (kind === "road") {
    return `
      roughnessFactor = mix( roughnessFactor, 0.08, seasonMaskPuddle * 0.9 );
      roughnessFactor = mix( roughnessFactor, 0.28, uRain * 0.55 );
      roughnessFactor = mix( roughnessFactor, 0.92, seasonMaskSnow * 0.85 );
    `;
  }
  if (kind === "car") {
    return `
      roughnessFactor = mix( roughnessFactor, 0.05, seasonMaskPuddle * 0.65 );
      roughnessFactor = mix( roughnessFactor, 0.86, seasonMaskSnow );
    `;
  }
  return `
    roughnessFactor = mix( roughnessFactor, max( 0.12, roughnessFactor * 0.45 ), seasonMaskPuddle * 0.85 );
    roughnessFactor = mix( roughnessFactor, max( 0.35, roughnessFactor * 0.76 ), uRain * 0.45 );
    roughnessFactor = mix( roughnessFactor, 0.90, seasonMaskSnow * 0.78 );
  `;
}

/**
 * Enhances a Three.js MeshStandardMaterial / MeshPhysicalMaterial with real-time seasonal
 * snow accumulation, Monsoon puddle wetness, and Summer warmth driven by SEASON_UNIFORMS.
 */
export function applySeasonalShader(
  material,
  { kind = "architecture", snowStrength = 0.9, wetStrength = 0.55 } = {}
) {
  if (!material) return material;
  const cacheKey = `season-${kind}-${snowStrength.toFixed(2)}-${wetStrength.toFixed(2)}`;
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSnow = SEASON_UNIFORMS.uSnow;
    shader.uniforms.uRain = SEASON_UNIFORMS.uRain;
    shader.uniforms.uSummer = SEASON_UNIFORMS.uSummer;
    shader.uniforms.uTime = SEASON_UNIFORMS.uTime;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SEASON_VERT_DECL}`)
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>\n${SEASON_VERT_BODY}`);

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SEASON_FRAG_DECL}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${buildColorSnippet(kind, snowStrength, wetStrength)}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>\n${buildRoughnessSnippet(kind)}`
      );
  };
  material.needsUpdate = true;
  return material;
}
