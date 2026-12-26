import { Color, Vector2 } from "three";
import {
  SEASON_FRAG_DECL,
  SEASON_UNIFORMS,
  SEASON_VERT_BODY,
  SEASON_VERT_DECL,
  buildColorSnippet,
  buildRoughnessSnippet,
  chainOnBeforeCompile,
} from "./seasonalMaterial";

/**
 * Automotive Clearcoat Metallic Flake Shader (PPG/Dupont style):
 * - Multi-scale high-frequency cell-hash micro-flake normal perturbation
 * - Pearlescent Fresnel flop color shift (view-angle dependent base -> bright metallic tint)
 * - Sharp directional sun-glint sparkle flecks that flash realistically as car or camera moves
 * - Fully combined with seasonal rain wetness & winter snow dusting
 */
export function applyClearcoatFlakeShader(
  material,
  {
    flopColor = "#38bdf8",
    flakeScale = 240.0,
    flakeStrength = 0.65,
    snowStrength = 0.45,
    wetStrength = 0.92,
  } = {}
) {
  if (!material) return material;
  const flopCol = new Color(flopColor);
  const key = `ccflake-${flopColor}-${flakeScale.toFixed(0)}-${flakeStrength.toFixed(2)}`;

  return chainOnBeforeCompile(material, key, (shader) => {
    shader.uniforms.uSnow = SEASON_UNIFORMS.uSnow;
    shader.uniforms.uRain = SEASON_UNIFORMS.uRain;
    shader.uniforms.uSummer = SEASON_UNIFORMS.uSummer;
    shader.uniforms.uTime = SEASON_UNIFORMS.uTime;
    shader.uniforms.uSunDir = SEASON_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = SEASON_UNIFORMS.uSunColor;
    shader.uniforms.uSunIntensity = SEASON_UNIFORMS.uSunIntensity;
    shader.uniforms.uFlopColor = { value: flopCol.clone() };
    shader.uniforms.uFlakeScale = { value: flakeScale };
    shader.uniforms.uFlakeStrength = { value: flakeStrength };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vFlakeObjPos;\n${SEASON_VERT_DECL}`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>\nvFlakeObjPos = position;\n${SEASON_VERT_BODY}`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec3 uFlopColor;
uniform float uFlakeScale;
uniform float uFlakeStrength;
varying vec3 vFlakeObjPos;
${SEASON_FRAG_DECL}

vec3 flakeHash33(vec3 p3) {
  p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yxx) * p3.zyx);
}
`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
${buildColorSnippet("car", snowStrength, wetStrength)}
{
  vec3 ccViewDir = normalize( cameraPosition - vSeasonWorldPos );
  vec3 ccNorm = normalize( vSeasonWorldNormal );
  float ndv = clamp( dot( ccNorm, ccViewDir ), 0.0, 1.0 );
  // Pearlescent two-tone metallic paint flop (vivid highlight near mid/grazing viewing angles)
  float flopMask = pow( 1.0 - ndv, 2.2 ) * ( 1.0 - seasonMaskSnow );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFlopColor * 0.92 + diffuseColor.rgb * 0.35, flopMask * 0.42 );
}
`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>\n${buildRoughnessSnippet("car")}`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  // Tri-planar micro-metallic paint flake sparkle grid anchored to vehicle body
  vec3 viewDirW = normalize( cameraPosition - vSeasonWorldPos );
  vec3 worldN = normalize( vSeasonWorldNormal );
  vec3 sunDirW = normalize( uSunDir );
  vec3 halfVec = normalize( sunDirW + viewDirW );
  float distToCam = length( cameraPosition - vSeasonWorldPos );
  float distFade = 1.0 - smoothstep( 14.0, 38.0, distToCam );

  vec3 cellA = floor( vFlakeObjPos * uFlakeScale );
  vec3 cellB = floor( ( vFlakeObjPos + vec3( 0.0023, 0.0017, 0.0031 ) ) * ( uFlakeScale * 1.63 ) );
  vec3 rndA = flakeHash33( cellA );
  vec3 rndB = flakeHash33( cellB );

  vec3 jitterA = normalize( worldN + ( rndA * 2.0 - 1.0 ) * 0.46 );
  vec3 jitterB = normalize( worldN + ( rndB * 2.0 - 1.0 ) * 0.54 );

  float flakeMaskA = smoothstep( 0.45, 0.96, rndA.z );
  float flakeMaskB = smoothstep( 0.62, 0.98, rndB.x );

  float specA = pow( max( dot( jitterA, halfVec ), 0.0 ), 38.0 ) * flakeMaskA;
  float specB = pow( max( dot( jitterB, halfVec ), 0.0 ), 76.0 ) * flakeMaskB * 1.45;
  // Secondary sky/environment glint shimmer at grazing angles
  float envGlint = pow( max( dot( jitterA, viewDirW ), 0.0 ), 18.0 ) * flakeMaskA * 0.14;

  float litFace = smoothstep( -0.1, 0.35, dot( worldN, sunDirW ) );
  float clearMask = ( 1.0 - seasonMaskSnow ) * mix( 1.0, 0.45, uRain );
  float sparkle = ( ( specA * 0.9 + specB ) * litFace * ( uSunIntensity * 0.45 ) + envGlint ) * distFade * clearMask * uFlakeStrength;

  // Sparkles reflect a crisp blend of silver-white sun & pearlescent flop color
  vec3 sparkleTint = mix( uFlopColor, vec3( 1.0, 0.99, 0.96 ), 0.62 ) * uSunColor;
  totalEmissiveRadiance += sparkleTint * sparkle;
}
`
      );
  });
}

/**
 * Steep Parallax Occlusion Mapping (POM) + Derivative Cotangent TBN + Seasonal Shader.
 * Gives flat asphalt cracks, plaza pavers, bark furrows, and granite boulders genuine
 * 3D parallax depth, self-shadowed crevices, and crisp height-derived normal relief —
 * with zero pre-baked vertex tangents required!
 */
export function applyParallaxOcclusionShader(
  material,
  {
    heightMap,
    pomScale = 0.045,
    layers = 12,
    uvRepeat = [1, 1],
    maxDist = 68,
    normalStrength = 3.2,
    kind = "architecture",
    snowStrength = 0.9,
    wetStrength = 0.6,
  } = {}
) {
  if (!material || !heightMap) return material;
  const key = `pom-${kind}-${layers}-${pomScale.toFixed(3)}-${maxDist.toFixed(0)}-${snowStrength.toFixed(2)}`;
  const repeatVec = new Vector2(uvRepeat[0], uvRepeat[1]);

  return chainOnBeforeCompile(material, key, (shader) => {
    shader.uniforms.uSnow = SEASON_UNIFORMS.uSnow;
    shader.uniforms.uRain = SEASON_UNIFORMS.uRain;
    shader.uniforms.uSummer = SEASON_UNIFORMS.uSummer;
    shader.uniforms.uTime = SEASON_UNIFORMS.uTime;
    shader.uniforms.uSunDir = SEASON_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = SEASON_UNIFORMS.uSunColor;
    shader.uniforms.uSunIntensity = SEASON_UNIFORMS.uSunIntensity;
    shader.uniforms.uPomHeightMap = { value: heightMap };
    shader.uniforms.uPomScale = { value: pomScale };
    shader.uniforms.uPomNormalStrength = { value: normalStrength };
    shader.uniforms.uPomRepeat = { value: repeatVec.clone() };
    shader.uniforms.uPomMaxDist = { value: maxDist };

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SEASON_VERT_DECL}`)
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>\n${SEASON_VERT_BODY}`);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D uPomHeightMap;
uniform float uPomScale;
uniform float uPomNormalStrength;
uniform vec2 uPomRepeat;
uniform float uPomMaxDist;
${SEASON_FRAG_DECL}

// Compute screen-space cotangent frame (no vertex tangents needed)
mat3 computePomTbn(vec3 N, vec3 p, vec2 uv) {
  vec3 dp1 = dFdx(p);
  vec3 dp2 = dFdy(p);
  vec2 duv1 = dFdx(uv);
  vec2 duv2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, N);
  vec3 dp1perp = cross(N, dp1);
  vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
  float invmax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-6);
  return mat3(T * invmax, B * invmax, N);
}

vec2 steepParallaxUv(vec2 uv, vec3 viewDirTangent, float scale) {
  const float numLayers = ${layers.toFixed(1)};
  float layerDepth = 1.0 / numLayers;
  float curLayerDepth = 0.0;
  vec2 P = viewDirTangent.xy * scale / max(abs(viewDirTangent.z), 0.56);
  vec2 deltaUv = P / numLayers;

  vec2 curUv = uv;
  float curDepth = 1.0 - texture2D(uPomHeightMap, curUv).r;

  for (int i = 0; i < ${layers}; i++) {
    if (curLayerDepth >= curDepth) break;
    curUv -= deltaUv;
    curDepth = 1.0 - texture2D(uPomHeightMap, curUv).r;
    curLayerDepth += layerDepth;
  }

  // Linear interpolation refinement for crisp crack walls without stepping bands
  vec2 prevUv = curUv + deltaUv;
  float afterDepth = curDepth - curLayerDepth;
  float beforeDepth = (1.0 - texture2D(uPomHeightMap, prevUv).r) - curLayerDepth + layerDepth;
  float w = afterDepth / (afterDepth - beforeDepth + 1e-5);
  return mix(curUv, prevUv, clamp(w, 0.0, 1.0));
}
`
      )
      .replace(
        "#include <color_fragment>",
        `
float pomDepthAo = 1.0;
vec2 pomFinalUv = vSeasonUv * uPomRepeat;
mat3 pomTbn = mat3(1.0);
float pomActiveWeight = 0.0;
{
  vec3 pomViewVec = cameraPosition - vSeasonWorldPos;
  float pomDist = length(pomViewVec);
  pomActiveWeight = 1.0 - smoothstep(uPomMaxDist * 0.48, uPomMaxDist, pomDist);
  if (pomActiveWeight > 0.01) {
    vec3 geomN = normalize(vSeasonWorldNormal);
    pomTbn = computePomTbn(geomN, -pomViewVec, vSeasonUv * uPomRepeat);
    vec3 pomVDir = normalize(pomViewVec);
    vec3 viewDirTS = normalize(vec3(dot(pomTbn[0], pomVDir), dot(pomTbn[1], pomVDir), dot(pomTbn[2], pomVDir)));
    vec2 baseUv = vSeasonUv * uPomRepeat;
    vec2 shiftedUv = steepParallaxUv(baseUv, viewDirTS, uPomScale * pomActiveWeight);
    pomFinalUv = shiftedUv;
    float hSample = texture2D(uPomHeightMap, shiftedUv).r;
    pomDepthAo = mix(1.0, 0.62 + 0.38 * hSample, pomActiveWeight);
  }
}
#include <color_fragment>
{
  diffuseColor.rgb *= pomDepthAo;
}
${buildColorSnippet(kind, snowStrength, wetStrength)}
`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>\n${buildRoughnessSnippet(kind)}`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
{
  if (pomActiveWeight > 0.01 && seasonMaskSnow < 0.85) {
    float eps = 0.0038;
    float hL = texture2D(uPomHeightMap, pomFinalUv - vec2(eps, 0.0)).r;
    float hR = texture2D(uPomHeightMap, pomFinalUv + vec2(eps, 0.0)).r;
    float hD = texture2D(uPomHeightMap, pomFinalUv - vec2(0.0, eps)).r;
    float hU = texture2D(uPomHeightMap, pomFinalUv + vec2(0.0, eps)).r;
    vec3 nTS = normalize(vec3((hL - hR) * uPomNormalStrength, (hD - hU) * uPomNormalStrength, 1.0));
    vec3 perturbedW = normalize(pomTbn * nTS);
    vec3 perturbedV = normalize((viewMatrix * vec4(perturbedW, 0.0)).xyz);
    normal = normalize(mix(normal, perturbedV, pomActiveWeight * (1.0 - seasonMaskSnow * 0.78)));
  }
}
`
      );
  });
}
