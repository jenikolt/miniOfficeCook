// Правка стандартного материала three, одна на всё приложение: лампа над столом, гирлянда, свет из окон, лампочки холодильников,
// фактура краски, металла, ткани и покрытий. Меняется ShaderLib, поэтому действует и на чужие MeshStandardMaterial, и на clone().
// Источников three всего два (солнце с тенью и небо); остальной свет считается здесь по формулам — это дёшево и не растит число программ.
import * as THREE from 'three';
import { AT, FRIDGE, OFFICE, OFFICE_WINDOW, ROOM, WINDOW } from '../core/layout';
import { A, artUniform, blank, sharedTexture } from './shared';

/** Особенности материала. Числа уходят в униформы uLook, поэтому на всю палитру хватает нескольких программ; clone() их сохраняет. */
export interface Look {
  /** пятна и разводы, 0..1 */ grime?: number;
  /** рельеф: сила и размер плитки, м */ peel?: number;
  peelT?: number;
  /** потёртости на рёбрах, 0..1 */ wear?: number;
  /** что видно под стёртой краской, sRGB */ under?: number;
  /** пыль у пола, 0..1 */ dust?: number;
  /** царапины, 0..1 */ scratch?: number;
  /** шлифовка вдоль U: сила и размер плитки, м */ brush?: number;
  brushT?: number;
  /** волокно: 1 — бумага и картон, 2 — ткань, 3 — кожа и резина; сила и плитка, м */ fiber?: 1 | 2 | 3;
  fiberK?: number;
  fiberT?: number;
  /** ворс: светлая кайма */ fuzz?: number;
  /** просвечивает: еда, листья, ткань, 0..1 */ thin?: number;
  /** рисунок покрытия: карта, метров на плитку, сила рельефа (0 — карта цветная), по миру ли */ pat?: 'lino' | 'stone' | 'tile' | 'carpet';
  patT?: number;
  patN?: number;
  patWorld?: boolean;
  /** глянцевый пол: отражает холодильники и мебель */ floor?: boolean;
  /** эмаль холодильника: свой оконный блик */ enamel?: boolean;
  /** светится: 1 — всегда, 2 — лампы помещения, 3 — огоньки гирлянды и индикаторы */ glow?: 1 | 2 | 3;
  /** прозрачное: блики плотнее самого стекла */ glass?: boolean;
}
export const swap = (src: string, a: string, b: string) => {
  if (!src.includes(a)) console.warn('Шейдер three изменился:', a);
  return src.replace(a, () => b);
};
const f = (v: number) => v.toFixed(4),
  v3 = (x: number, y: number, z: number) => `vec3( ${f(x)}, ${f(y)}, ${f(z)} )`;
const T = AT.table,
  L = FRIDGE.left,
  R = FRIDGE.right,
  W = WINDOW,
  O = OFFICE_WINDOW;
const COMMON = /* glsl */ `
uniform vec4 uArt[ ${artUniform.value.length} ]; uniform sampler2D tDetail, tRelief, tBrush, tFiber, tPat;
uniform mat3 normalMatrix; uniform vec4 uLook[ 7 ];
varying vec3 vArtP, vArtN;
#define kGRIME uLook[ 0 ].x
#define kSCRATCH uLook[ 0 ].y
#define kWEAR uLook[ 0 ].z
#define kDUST uLook[ 0 ].w
#define kPEEL uLook[ 1 ].xy
#define kFUZZ uLook[ 1 ].z
#define kTHIN uLook[ 1 ].w
#define kBRUSH uLook[ 2 ]
#define kFIBER uLook[ 3 ]
#define kUNDER uLook[ 4 ].rgb
#define kGLOW uLook[ 4 ].w
#define kSURF uLook[ 5 ].x
#define kGLASS uLook[ 5 ].y
#define kPAT uLook[ 6 ]
#define aENV uArt[ ${A.ENV} ]
#define aFILL uArt[ ${A.FILL} ]
#define aFCOL uArt[ ${A.FCOL} ]
#define aLAMP uArt[ ${A.LAMP} ]
#define aLCOL uArt[ ${A.LCOL} ]
#define aWIN uArt[ ${A.WIN} ]
#define aTREE uArt[ ${A.TREE} ]
#define aBULB uArt[ ${A.BULB} ]
#define aETINT uArt[ ${A.ETINT} ]
vec2 artUV( vec3 p, vec3 n ) { vec3 q = abs( n ); return q.y > max( q.x, q.z ) ? p.xz : q.x > q.z ? p.zy + 0.31 : p.xy + 0.63; }
float artHash( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float artSpec( vec3 N, vec3 V, vec3 l, float al, float NV ) {
  vec3 h = normalize( V + l ); float nh = clamp( dot( N, h ), 0.0, 1.0 ), nl = clamp( dot( N, l ), 0.0, 1.0 ), a2 = al * al, k = al * 0.5;
  return a2 / ( 3.1416 * pow( nh * nh * ( a2 - 1.0 ) + 1.0, 2.0 ) ) * 0.25 / ( ( NV * ( 1.0 - k ) + k ) * ( nl * ( 1.0 - k ) + k ) ) * nl;
}
/* внутри ли холодильника: 1 — да; камеры над морозилкой */
float artIn( vec3 p, vec3 c ) { vec3 q = abs( p - c - vec3( 0.0, 1.16, 0.0 ) ); return smoothstep( 0.33, 0.31, q.x ) * smoothstep( 0.68, 0.62, q.y ) * smoothstep( 0.335, 0.30, q.z ); }
/* видно ли солнце через окно правой стены; край размыт тем сильнее, чем дальше */
float artBeam( vec3 p, vec3 l ) {
  float t = max( ${f(W.x)} - p.x, 0.0 ) / max( l.x, 0.05 ), s = 0.015 + 0.012 * t; vec2 q = abs( ( p + l * t ).yz - vec2( ${f((W.y0 + W.y1) / 2)}, ${f(W.z)} ) ) - vec2( ${f((W.y1 - W.y0) / 2 - 0.07)}, ${f(W.w / 2 - 0.07)} );
  float mull = smoothstep( 0.05, 0.05 + s * 2.0, abs( ( p + l * t ).z - ${f(W.z)} ) );
  return smoothstep( s, -s, q.x ) * smoothstep( s, -s, q.y ) * mull;
}
/* шарики гирлянды: цвет зависит от стороны ёлки */
vec3 artGarland( vec3 d, float t ) { return vec3( 1.0, 0.66, 0.42 ) * 0.80 + 0.17 * cos( 6.2832 * ( atan( d.z, d.x ) * 0.159 * 2.0 + d.y * 0.35 + vec3( 0.0, 0.33, 0.67 ) ) + sin( t * 0.7 ) * 0.8 ); }
`;
/** Фактура: после нормалей и до расчёта света. */
const SURFACE = /* glsl */ `
  vec3 aP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, aG = ( vec4( nonPerturbedNormal, 0.0 ) * viewMatrix ).xyz;
  vec3 aO = normalize( vArtN ); vec2 aU = artUV( vArtP, aO );
  /* ветви по униформам: на всю палитру одна программа, ненужное карта не читает */
  vec3 aD = vec3( 0.5 ), aD2 = vec3( 0.5 );
  if ( kSURF > 0.5 ) {
    aD = texture2D( tDetail, aU * 0.31 ).rgb; aD2 = texture2D( tDetail, aU * 1.37 + 0.37 ).rgb;
    float k = ( ( aD.r - 0.5 ) * 0.8 + ( aD2.r - 0.5 ) * 0.35 + ( aD2.g - 0.5 ) * 0.22 ) * kGRIME;
    diffuseColor.rgb *= clamp( 1.0 + k, 0.3, 1.5 ); roughnessFactor = clamp( roughnessFactor - k * 0.35, 0.04, 1.0 );
    k = aD2.b * kSCRATCH; roughnessFactor = min( roughnessFactor + k * 0.25, 1.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.25 + 0.03, k * 0.5 );
  }
  if ( kBRUSH.y > 0.0 ) {
    vec3 s = texture2D( tBrush, aU * kBRUSH.y ).rgb; float k = ( ( s.r - 0.5 ) * 0.75 + ( s.g - 0.5 ) * 0.5 ) * kBRUSH.x;
    diffuseColor.rgb *= 1.0 + k; roughnessFactor = clamp( roughnessFactor + k * 0.45, 0.05, 1.0 );
  }
  if ( kFIBER.w > 0.0 )
    diffuseColor.rgb *= 1.0 + dot( texture2D( tFiber, aU * kFIBER.w ).rgb - vec3( 0.45, 0.55, 0.70 ), kFIBER.rgb );
  vec3 aB = vec3( 0.0 );
  if ( kPAT.x > 0.0 ) { /* покрытие: плиток на метр, 1 — цветная карта, 2 — нормаль и яркость */
    vec3 s = texture2D( tPat, ( kPAT.w > 0.5 ? artUV( aP, aG ) : aU ) * kPAT.x ).rgb;
    if ( kPAT.y < 1.5 ) diffuseColor.rgb *= pow( s, vec3( 2.2 ) ) * 1.6;
    else { diffuseColor.rgb *= s.b * s.b * 1.6; aB += vec3( s.rg * 2.0 - 1.0, 0.0 ) * kPAT.z; roughnessFactor = mix( 0.85, roughnessFactor, smoothstep( 0.55, 0.72, s.b ) ); }
  }
  if ( kSURF > 0.5 && kPEEL.x > 0.0 ) aB.xy += ( texture2D( tRelief, aU * kPEEL.y ).rg * 2.0 - 1.0 ) * kPEEL.x;
  if ( aB.x != 0.0 || aB.y != 0.0 ) { vec3 w = abs( kPAT.w > 0.5 ? aG : aO );
    aB = w.y > max( w.x, w.z ) ? vec3( aB.x, 0.0, aB.y ) : w.x > w.z ? vec3( 0.0, aB.y, aB.x ) : vec3( aB.xy, 0.0 );
    normal = normalize( normal + normalMatrix * aB ); }
  if ( kSURF > 0.5 ) {
  /* выпуклое ребро: нормаль расходится быстрее, чем точка */
  if ( kWEAR > 0.0 ) { vec3 nx = dFdx( nonPerturbedNormal ), ny = dFdy( nonPerturbedNormal ), px = dFdx( vViewPosition ), py = dFdy( vViewPosition );
    float c = -( dot( nx, px ) + dot( ny, py ) ) / max( dot( px, px ) + dot( py, py ), 1e-9 );
    float k = smoothstep( 60.0, 190.0, c ) * smoothstep( 0.50, 0.72, aD2.r * 0.6 + aD.r * 0.5 ) * kWEAR;
    diffuseColor.rgb = mix( diffuseColor.rgb, kUNDER, k * 0.65 ); roughnessFactor = mix( roughnessFactor, 0.45, k ); }
  { float k = ( 1.0 - smoothstep( 0.0, 0.20, aP.y + ( aD.r - 0.5 ) * 0.14 ) ) * ( 1.0 - abs( aG.y ) * 0.6 );
    k *= kDUST; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.40, 0.36, 0.30 ), k * 0.4 ); roughnessFactor = mix( roughnessFactor, 0.9, k ); metalnessFactor *= 1.0 - k * 0.7; }
  }
  #ifdef ART_FLOOR
  { vec3 a = texture2D( tDetail, aP.xz * 0.11 ).rgb; roughnessFactor = clamp( roughnessFactor + ( a.r - 0.45 ) * 0.30, 0.14, 1.0 ); diffuseColor.rgb *= 1.0 + ( a.r - 0.5 ) * 0.08; }
  #endif`;
/** Свои источники. Идёт после карты окружения. */
const LIGHT = /* glsl */ `
  { vec3 N = ( vec4( normal, 0.0 ) * viewMatrix ).xyz, V = normalize( cameraPosition - aP ), R = reflect( -V, N );
    float NV = clamp( dot( N, V ), 1e-3, 1.0 ), al = max( material.roughness * material.roughness, 0.004 ), day = 1.0 - aENV.x;
    vec3 E = vec3( 0.0 ), S = vec3( 0.0 );
    irradiance *= aETINT.rgb; radiance *= aETINT.rgb;
    #ifdef ART_FLOOR
    { /* отражение у пола: плоскость фасадов z = -1.75, в ней красные холодильники, выше — светлая стена */
      vec3 r = normalize( R + vec3( 0.0, 1e-3, 0.0 ) ); float t = r.z < -1e-3 ? min( ( aP.z + 1.75 ) / -r.z, 12.0 ) : 12.0; vec2 h = aP.xy + r.xy * t;
      float bl = 0.03 + material.roughness * 0.22 * t;
      float red = smoothstep( ${f(L[0] - 0.35)} - bl, ${f(L[0] - 0.35)} + bl, h.x ) * smoothstep( ${f(R[0] + 0.35)} + bl, ${f(R[0] + 0.35)} - bl, h.x ) * smoothstep( 1.85 + bl, 1.85 - bl, h.y );
      float low = smoothstep( -1.8 - bl, -1.8 + bl, h.x ) * smoothstep( 2.2 + bl, 2.2 - bl, h.x ) * smoothstep( 0.9 + bl, 0.9 - bl, h.y );
      float back = step( r.z, -1e-3 ); vec3 box = mix( vec3( 0.62, 0.60, 0.54 ), vec3( 0.50, 0.48, 0.43 ), low ); box = mix( box, vec3( 0.52, 0.025, 0.02 ), red );
      radiance = mix( radiance, box * ( dot( irradiance, vec3( 0.25 ) ) ) , 0.85 * back ); }
    #endif
    /* в углах и у пола света меньше: на телефоне нет затенения щелей */
    { float c = mix( 0.84, 1.0, smoothstep( 0.0, 0.35, aP.y + abs( N.y ) * 0.4 ) ) * mix( 0.80, 1.0, smoothstep( 0.0, 0.7, aP.z - ${f(ROOM.z0)} + max( N.z, 0.0 ) * 0.7 ) );
      if ( aP.y < -0.02 ) c = 1.0; irradiance *= c; }
    /* внутри холодильника свой свет: общий туда почти не попадает */
    float in0 = 0.0;
    if ( aP.x < ${f(R[0] + 0.9)} && aP.z < -0.9 && aP.x > ${f(L[0] - 0.9)} ) {
      float a = artIn( aP, ${v3(...(L as [number, number, number]))} ), b = artIn( aP, ${v3(...(R as [number, number, number]))} ); in0 = max( a, b );
      vec3 cl = vec3( 0.93, 1.0, 1.04 ), cr = vec3( 1.06, 0.96, 0.76 );
      irradiance *= 1.0 - 0.55 * in0; radiance *= 1.0 - 0.5 * in0;
      vec3 l = normalize( vec3( ( a > b ? ${f(L[0])} : ${f(R[0])} ) - aP.x, 1.25, ${f(L[2] + 0.5)} - aP.z ) );
      E += ( a * cl * 1.25 + b * cr * 1.0 ) * ( 0.62 + 0.38 * dot( N, l ) ) * 1.55; S += ( a * cl + b * cr ) * artSpec( N, V, l, al + 0.1, NV ) * 1.2;
    }
    /* наружу из открытой двери свет падает на дверь, пол и того, кто открыл */
    if ( aBULB.x + aBULB.y > 0.01 && aP.z < 1.4 && aP.x < 0.6 && aP.x > ${f(ROOM.x0)} )
      for ( int i = 0; i < 2; i ++ ) { float k = i == 0 ? aBULB.x : aBULB.y; if ( k < 0.01 ) continue;
        vec3 l = ( i == 0 ? ${v3(L[0], 1.25, L[2] + 0.1)} : ${v3(R[0], 1.25, R[2] + 0.1)} ) - aP; float d2 = dot( l, l ); l /= sqrt( d2 );
        E += ( i == 0 ? vec3( 0.93, 1.0, 1.04 ) : vec3( 1.06, 0.96, 0.76 ) ) * k * aBULB.z * ( 1.0 - in0 ) * smoothstep( ${f(L[2] + 0.25)}, ${f(L[2] + 0.45)}, aP.z ) * max( dot( N, l ) * 0.8 + 0.2, 0.0 ) / ( 0.35 + d2 ) * smoothstep( 9.0, 4.0, d2 ); }
    /* заполняющий свет спереди сверху: без тени, поэтому мягкий, с заходом за край */
    { float fl = aFILL.w * clamp( dot( N, aFILL.xyz ) * 0.72 + 0.28, 0.0, 1.0 ) * ( 1.0 - 0.6 * in0 ); E += aFCOL.rgb * fl; S += aFCOL.rgb * fl * artSpec( N, V, aFILL.xyz, al + 0.12, NV ) * 0.5; }
    /* окна кухни и офиса — большие мягкие источники */
    if ( aWIN.w > 0.001 ) {
      for ( int i = 0; i < 2; i ++ ) {
        vec3 c = i == 0 ? ${v3(W.x, (W.y0 + W.y1) / 2, W.z)} : ${v3(O.x, (O.y0 + O.y1) / 2, O.z)}, m = i == 0 ? vec3( -1.0, 0.0, 0.0 ) : vec3( 0.0, 0.0, 1.0 );
        if ( i == 0 ? aP.x < ${f(ROOM.x0 - 0.02)} : aP.x > ${f(OFFICE.x1)} ) continue;
        vec3 l = c - aP; float d2 = dot( l, l ), d = sqrt( d2 ); l /= d;
        float k = aWIN.w * max( -dot( l, m ) + 0.12, 0.0 ) * 1.5 / ( 0.9 + d2 ) * ( 1.0 - in0 );
        E += aWIN.rgb * k * max( dot( N, l ) * 0.8 + 0.2, 0.0 ); S += aWIN.rgb * k * min( artSpec( N, V, l, al + 0.10, NV ), 5.0 ) * 0.6;
      }
    }
    /* лампа над столом: конус вниз, тень столешницы посчитана точно */
    if ( aLAMP.w > 0.001 && aP.x > ${f(ROOM.x0 - 0.1)} ) {
      vec3 l = aLAMP.xyz - aP; float d2 = dot( l, l ), d = sqrt( d2 ); l /= d;
      float k = aLAMP.w * ( 0.15 + 0.85 * smoothstep( 0.18, 0.62, l.y ) ) / ( 0.45 + d2 ) * step( aP.y, aLAMP.y + 0.4 );
      if ( aP.y < 0.72 ) { vec2 q = abs( aP.xz + l.xz / max( l.y, 0.05 ) * ( 0.74 - aP.y ) - vec2( ${f(T[0])}, ${f(T[2])} ) ) - vec2( 0.85, 0.425 ); float s = 0.02 + 0.10 * ( 0.74 - aP.y );
        k *= 1.0 - 0.88 * smoothstep( s, -s, max( q.x, q.y ) ); }
      k *= 1.0 - 0.7 * in0;
      E += aLCOL.rgb * k * max( dot( N, l ) * 0.92 + 0.08, 0.0 ); S += aLCOL.rgb * k * min( artSpec( N, V, l, al + 0.03, NV ), 8.0 ) * 0.7;
    }
    /* гирлянда: разноцветный свет вокруг ёлки */
    if ( aTREE.w > 0.001 && aP.x > 0.2 ) {
      vec3 l = aTREE.xyz - aP; l.y *= 0.6; float d2 = dot( l, l ); l /= sqrt( d2 ) + 1e-4; vec3 g = artGarland( -l, aENV.w );
      E += g * aTREE.w * ( d2 < 0.16 ? 0.55 : max( dot( N, l ) * 0.7 + 0.3, 0.0 ) ) / ( 0.45 + d2 );
    }
    /* микроволновка работает: тёплый свет из дверцы */
    if ( aBULB.w > 0.01 ) { vec3 l = ${v3(AT.micro[0] - 0.05, AT.micro[1] + 0.15, AT.micro[2] + 0.05)} - aP; float d2 = dot( l, l ); E += vec3( 1.0, 0.66, 0.30 ) * aBULB.w * max( dot( N, normalize( l ) ) * 0.8 + 0.2, 0.0 ) * 0.5 / ( 0.06 + d2 ); }
    /* утром карта отражений тёмная: металлу добавляем света самой кухни */
    radiance += irradiance * ( metalnessFactor * aENV.x * 0.13 );
    /* ворс и просвет */
    E += ( irradiance + E ) * ( kFUZZ * ( 1.0 - NV ) * ( 1.0 - NV ) + kTHIN * 0.22 );
    irradiance += E; radiance += S;
    #if defined( ART_COAT ) && ! defined( USE_CLEARCOAT )
      radiance += artEnamel( aP, aG, reflect( -V, normalize( mix( N, aG, 0.72 ) ) ) );
    #endif
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = clearcoatRadiance * aETINT.rgb;
      #ifdef ART_COAT
        clearcoatRadiance += artEnamel( aP, aG, reflect( -V, normalize( mix( N, aG, 0.72 ) ) ) );
      #endif
      if ( aLAMP.w > 0.001 ) { vec3 l = aLAMP.xyz - aP; float d2 = dot( l, l ); clearcoatRadiance += aLCOL.rgb * aLAMP.w / ( 0.45 + d2 ) * min( artSpec( N, V, l / sqrt( d2 ), 0.05, NV ), 10.0 ) * 0.5; }
    #endif
  }`;
/** Герой кадра: плоская дверца почти не ловит отражений, поэтому высокое окно с переплётом и мягкое небо над ним ставим сами.
 * Блик сдвигается вместе с камерой и повторяется на каждой дверце (шаг холодильников 0.78 м). */
const ENAMEL = /* glsl */ `
vec3 artEnamel( vec3 p, vec3 N, vec3 R ) {
  if ( p.x > -1.2 || p.z > -0.9 || abs( N.y ) > 0.5 ) return vec3( 0.0 );
  float sx = dot( p.xz - vec2( ${f(L[0] - 0.35)}, 0.0 ), normalize( vec2( N.z, -N.x ) + 1e-4 ) );
  float u = fract( ( sx + R.x * 0.55 ) / 0.78 + 0.02 ) * 0.78, y = p.y + 0.10 * u + R.y * 0.25;
  float w = smoothstep( 0.075, 0.090, u ) * smoothstep( 0.215, 0.200, u ) + 0.7 * smoothstep( 0.240, 0.250, u ) * smoothstep( 0.285, 0.272, u );
  w *= ( 0.25 + 0.75 * smoothstep( 0.75, 1.65, y ) ) * smoothstep( 1.80, 1.72, y ) * ( 1.0 - 0.75 * smoothstep( 0.016, 0.008, abs( y - 1.36 ) ) );
  vec3 sky = ( aETINT.rgb * 0.8 + aWIN.rgb ) * 0.9 * smoothstep( 0.9, 1.9, p.y ) * ( 1.0 - 0.55 * aENV.x );
  return ( aWIN.rgb * w * mix( 5.5, 3.6, aENV.x ) + sky ) * smoothstep( 0.5, 0.12, abs( N.y ) );
}
`;
let done = false;
const MAPS: Record<string, THREE.Texture> = {};
export function patchStandard(tex: (n: string) => THREE.Texture | null) {
  if (done) return;
  done = true;
  const P = THREE.ShaderLib.physical;
  P.uniforms.uArt = artUniform;
  // у чужих материалов без dress() все особенности нулевые
  P.uniforms.uLook = { value: Array.from({ length: 7 }, () => new THREE.Vector4()) };
  for (const [u, n] of [
    ['tDetail', 'detail'],
    ['tRelief', 'relief'],
    ['tBrush', 'brush'],
    ['tFiber', 'fiber'],
  ])
    P.uniforms[u] = { value: sharedTexture(tex(n)) ?? blank() };
  for (const n of ['lino', 'stone', 'tile', 'carpet']) {
    MAPS[n] = sharedTexture(tex(n)) ?? blank();
    MAPS[n].anisotropy = 8;
  }
  P.uniforms.tPat = { value: blank() };
  // чужой материал без dress() получает те же программы, что библиотечный
  THREE.MeshStandardMaterial.prototype.onBeforeCompile = setLook;
  let v = P.vertexShader;
  v = swap(v, '#include <common>', '#include <common>\nvarying vec3 vArtP, vArtN;');
  v = swap(
    v,
    'vViewPosition = - mvPosition.xyz;',
    `vViewPosition = - mvPosition.xyz; vArtP = position; vArtN = normal;
	#ifdef USE_INSTANCING
	  vArtP += instanceMatrix[ 3 ].xyz;
	#endif`,
  );
  P.vertexShader = v;
  let s = P.fragmentShader;
  s = swap(s, '#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + COMMON + ENAMEL);
  s = swap(s, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURFACE);
  s = swap(
    s,
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
  if ( kGLOW > 1.5 ) {
    if ( kGLOW < 2.5 ) totalEmissiveRadiance *= length( aP.xz - aLAMP.xz ) < 0.7 ? 0.35 + aENV.x * 0.9 : aLCOL.w;
    else if ( length( aP.xz - aTREE.xz ) < 0.95 ) { float h = artHash( floor( vArtP * 22.0 ) ); totalEmissiveRadiance *= ( 0.45 + 0.75 * smoothstep( -0.4, 0.6, sin( aENV.w * ( 0.9 + h ) + h * 31.0 ) ) ) * aENV.z; }
  }`,
  );
  // утренний луч входит только в окно кухни: стены макета светонепроницаемы, даже если тени не отбрасывают
  s = swap(
    s,
    '#include <lights_fragment_begin>',
    swap(
      THREE.ShaderChunk.lights_fragment_begin,
      'getDirectionalLightInfo( directionalLight, directLight );',
      `getDirectionalLightInfo( directionalLight, directLight );
		directLight.color *= mix( 1.0, artBeam( aP, ( vec4( directLight.direction, 0.0 ) * viewMatrix ).xyz ), smoothstep( 0.35, 1.0, aENV.x ) );`,
    ),
  );
  s = swap(s, '#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + LIGHT);
  s = swap(
    s,
    '#include <opaque_fragment>',
    `if ( kGLASS > 0.5 ) { /* стекло почти не рассеивает свет; зайчик на плоской панели ограничен */ totalSpecular = 0.6 * totalSpecular / ( 1.0 + totalSpecular ); float k = clamp( max( totalSpecular.r, max( totalSpecular.g, totalSpecular.b ) ), 0.0, 1.0 ), a = diffuseColor.a; diffuseColor.a = a + ( 1.0 - a ) * k;
      outgoingLight = ( ( totalDiffuse + totalEmissiveRadiance ) * a + totalSpecular ) / max( diffuseColor.a, 1e-3 ); }
  #include <opaque_fragment>`,
  );
  P.fragmentShader = s;
}
interface Dressed {
  artLook?: THREE.Vector4[];
  artPat?: THREE.Texture;
}
/** Подставить числа материала; функция одна на всех, поэтому программы у материалов общие. */
export function setLook(this: THREE.Material, p: THREE.WebGLProgramParametersWithUniforms) {
  const m = this as Dressed;
  if (m.artLook) p.uniforms.uLook = { value: m.artLook };
  if (m.artPat) p.uniforms.tPat = { value: m.artPat };
}
/** Включить особенности материала; clone() их сохраняет. surf — фактура (на слабых телефонах выключена, рисунок покрытий остаётся). */
export function dress<M extends THREE.MeshStandardMaterial>(m: M, k: Look, surf = true): M {
  const v = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w),
    under = new THREE.Color(k.under ?? 0x9a9c98),
    fk = k.fiberK ?? 0.3;
  const q = m as Dressed;
  q.artLook = [
    v(k.grime, k.scratch, k.wear, k.dust),
    v(k.peel, 1 / (k.peelT ?? 0.32), k.fuzz, k.thin),
    v(k.brush, surf && k.brush ? 1 / (k.brushT ?? 0.5) : 0),
    v(k.fiber === 1 ? fk : 0, k.fiber === 2 ? fk : 0, k.fiber === 3 ? fk : 0, surf && k.fiber ? 1 / (k.fiberT ?? 0.4) : 0),
    v(under.r, under.g, under.b, k.glow),
    v(surf && !k.glow && !k.glass ? 1 : 0, k.glass ? 1 : 0),
    v(k.pat ? 1 / (k.patT ?? 1) : 0, k.patN ? 2 : 1, k.patN, k.patWorld ? 1 : 0),
  ];
  if (k.pat) q.artPat = MAPS[k.pat];
  if (k.floor) (m.defines ??= {}).ART_FLOOR = 1;
  if (k.enamel) (m.defines ??= {}).ART_COAT = 1;
  m.onBeforeCompile = setLook;
  m.clone = (() => {
    const c = new (m.constructor as new () => M)().copy(m);
    c.defines = { ...m.defines };
    return dress(c, k, surf);
  }) as never;
  return m;
}
