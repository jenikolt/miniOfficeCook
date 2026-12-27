// Окна: рамы, подоконники, батареи и вид. Город (картинка художника view_city), снег, иней и рассвет считает один шейдер на оба окна (один вызов).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OFFICE_WINDOW as WO, WINDOW as WR } from '../core/layout';
import type { Ctx } from '../core/types';
import { canvasTex, Kit, type Zones } from './kit';
import { facade, WALL_T } from './shell';
const VERT = /* glsl */ `
attribute vec3 aT; attribute vec4 aE; attribute vec2 aS;
varying vec3 vP, vN, vT; varying vec4 vE; varying vec2 vS;
void main() {
  vP = (modelMatrix * vec4(position, 1.)).xyz; vN = normal; vT = aT; vE = aE; vS = aS;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const FRAG = /* glsl */ `
uniform sampler2D tCity; uniform float uT, uMood, uDawn;
varying vec3 vP, vN, vT; varying vec4 vE; varying vec2 vS;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
void main() {
  float night = uMood * (1. - uDawn * .75);
  vec3 d = normalize(vP - cameraPosition);
  float dn = -dot(d, normalize(vN));
  if (dn < 0.) { // снаружи: стекло с отсветом комнаты
    vec3 c = mix(vec3(.50, .60, .66), vec3(.16, .20, .30), night) + mix(vec3(0.), vec3(.42, .26, .10), night) * smoothstep(0., 1., vE.y);
    c += .10 * smoothstep(.0, .02, sin((vE.x * vE.z + vE.y * vE.w) * 3.2) - .82);
    gl_FragColor = vec4(c, 1.);
  } else {
    vec2 p = vec2(dot(vP, vT) - vS.x, vP.y - 1.65), q = vec2(dot(d, vT), d.y + .34) / (dn + .55);
    // картинка художника 3:2; взгляд сдвигает её слабее настоящей дали, иначе в окне остались бы одни крыши
    vec2 f = p + q * vec2(.42, .34), uv = vec2(vS.y + f.x / 3.3, clamp(.45 + f.y / 2.2, .004, .996));
    uv.x = 1. - abs(1. - mod(uv.x, 2.));
    vec3 pic = texture2D(tCity, uv).rgb;
    float l = dot(pic, vec3(.3, .6, .1)), y = uv.y;
    vec3 blue = mix(vec3(.016, .032, .085), vec3(.125, .215, .44), l) * (1. + .5 * smoothstep(.42, .75, y));
    // редкие горящие окна домов ниже горизонта
    vec2 g = floor(uv * vec2(150., 110.)), o = fract(uv * vec2(150., 110.)) - .5;
    float on = step(.972, h1(g)) * smoothstep(.62, .45, y) * smoothstep(.03, .2, y) * smoothstep(.5, .2, max(abs(o.x), abs(o.y))) * (1. - smoothstep(.5, .75, l));
    // ёлка на площади и окна, которые светятся на самой картинке
    on += smoothstep(.10, .30, pic.r - pic.b) * smoothstep(.45, .8, pic.r) * .9;
    blue += vec3(1., .58, .22) * on * 1.1;
    vec3 rise = pic * mix(vec3(.55, .50, .68), vec3(1.25, .86, .72), smoothstep(.25, .7, y)) + vec3(.5, .18, .05) * exp(-pow((y - .56) * 7., 2.)) + vec3(1., .58, .22) * on * .3;
    vec3 c = mix(pic * 1.4, mix(blue, rise, smoothstep(0., 1., uDawn)), uMood);
    // снег: три плана, дальний мельче
    vec3 flake = mix(vec3(1.05), vec3(.30, .38, .58), night);
    for (int i = 0; i < 3; i++) {
      float k = float(i), g = 9. - k * 2.6;
      vec2 s = (p + q * (.30 - .13 * k)) * g;
      s.y += uT * (.55 + .16 * k) * g * .55; s.x += sin(uT * .32 + k * 2.1 + s.y * .22) * .55;
      vec2 id = floor(s), z = fract(s) - .5;
      float r = h1(id + k * 17.3);
      z -= (vec2(h1(id + 4.1), h1(id + 9.7)) - .5) * .7;
      c = mix(c, flake, smoothstep(.11, .04, length(z)) * step(mix(.6, .84, night), r) * (.55 + .2 * k));
    }
    // иней по углам и нижнему краю
    vec2 m = vE.xy * vE.zw; float e = min(min(m.x, vE.z - m.x), min(m.y * .8, vE.w - m.y));
    float fr = smoothstep(.17, .0, e + (noise(m * 16.) - .5) * .12 + (noise(m * 47.) - .5) * .05 + .02);
    c = mix(c, mix(vec3(.97, 1., 1.03), vec3(.22, .30, .48), night), fr * .72);
    // отсвет стекла под острым углом
    c = mix(c, mix(vec3(.95, .96, .95), vec3(.30, .24, .20), night), pow(1. - dn, 3.) * .3);
    gl_FragColor = vec4(c, 1.);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function pane(w: number, h: number, ry: number, x: number, y: number, z: number, t: [number, number, number], shift: number) {
  const g = new THREE.PlaneGeometry(w, h),
    n = g.attributes.uv.count,
    e = new Float32Array(n * 4),
    a = new Float32Array(n * 3),
    c = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    e.set([g.attributes.uv.getX(i), g.attributes.uv.getY(i), w, h], i * 4);
    a.set(t, i * 3);
    c.set([x * t[0] + z * t[2], shift], i * 2);
  }
  g.setAttribute('aE', new THREE.BufferAttribute(e, 4));
  g.setAttribute('aS', new THREE.BufferAttribute(c, 2));
  g.setAttribute('aT', new THREE.BufferAttribute(a, 3));
  return g.rotateY(ry).translate(x, y, z);
}
export function buildWindows(ctx: Ctx, zones: Zones) {
  const K = new Kit(ctx, zones.kitchen),
    O = new Kit(ctx, zones.office),
    h = WR.y1 - WR.y0,
    my = (WR.y0 + WR.y1) / 2,
    zo = WO.z;
  // картинка художника; без неё — просто пасмурное небо над снегом
  const tex =
    ctx.assets.texture('view_city') ??
    canvasTex(8, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#c9d3dc');
      g.addColorStop(0.55, '#e6eaee');
      g.addColorStop(0.6, '#aab6bf');
      g.addColorStop(1, '#eef2f5');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
  const U = { tCity: { value: tex }, uT: { value: 0 }, uMood: { value: 0 }, uDawn: { value: 0 } },
    mat = new THREE.ShaderMaterial({ name: 'window', vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide });
  const view = new THREE.Mesh(
    mergeGeometries([
      pane(WR.w, h, -Math.PI / 2, WR.x + 0.012, my, WR.z, [0, 0, 1], 0.6),
      pane(WO.w, h, 0, WO.x, my, zo - 0.012, [1, 0, 0], 0.4),
    ]),
    mat,
  );
  view.name = 'window:view';
  view.matrixAutoUpdate = false;
  ctx.fixed.add(view);
  // локально: x вдоль окна, z внутрь комнаты, начало — середина низа проёма на поверхности стены
  const dress = (k: Kit, w: number) => {
    const has = ctx.assets.has('window_frame');
    if (has) k.model('window_frame', [0, 0, -0.012], 0, { scale: [w / 1.9, 1, 1] });
    else {
      for (const s of [-1, 0, 1]) k.box('white', [0.06, h, 0.09], [s * (w / 2 - 0.03), 0, -0.02], { r: 0.008 });
      for (const y of [0, h - 0.06]) k.box('white', [w, 0.06, 0.09], [0, y, -0.02], { r: 0.008 });
    }
    // откосы закрывают кирпич в проёме
    const d = WALL_T,
      m = facade(ctx);
    for (const s of [-1, 1]) k.span(m, s < 0 ? [-w / 2 - 0.002, -w / 2 + 0.012] : [w / 2 - 0.012, w / 2 + 0.002], [0, h], [-d - 0.002, -0.03]);
    k.span(m, [-w / 2, w / 2], [h - 0.012, h + 0.002], [-d - 0.002, -0.03]);
    // подоконник: верх y = .92, отлив и снег снаружи
    if (ctx.assets.has('sill')) k.model('sill', [0, 0.87 - WR.y0, 0.11], 0, { scale: [(w + 0.2) / 2.1, 1, 1] });
    else k.box('white', [w + 0.2, 0.05, 0.28], [0, 0.87 - WR.y0, 0.11], { r: 0.012, cast: true });
    k.box('steel', [w + 0.06, 0.012, d + 0.02], [0, 0, -d / 2 - 0.06], { r: 0.003 });
    for (let i = 0; i < 5; i++) {
      const l = (w / 5) * 1.18;
      k.box('snow', [l, 0.045 + 0.03 * Math.abs(Math.sin(i * 2.4 + w)), 0.13], [-w / 2 + ((i + 0.5) * w) / 5, 0.008, -d + 0.01], { r: 0.026 });
    }
  };
  dress(K.at(WR.x, WR.y0, WR.z, -Math.PI / 2), WR.w);
  dress(O.at(WO.x, WO.y0, zo), WO.w);
  // батареи и стояк
  K.model('radiator', [WR.x - 0.09, 0.14, WR.z], -Math.PI / 2);
  O.model('radiator', [WO.x + 0.25, 0.14, zo + 0.09], 0);
  for (const [i, z] of [-1.62, -1.72].entries()) {
    K.cyl('white', 0.014, 2.8, [WR.x - 0.045, 0, z], { seg: 10 });
    K.cyl('white', 0.011, 0.42 + i * 0.1, [WR.x - 0.045, i ? 0.22 : 0.66, z], { axis: 'z', seg: 8 });
  }
  return (dt: number) => {
    U.uT.value = (U.uT.value + dt) % 4096;
    U.uMood.value = ctx.env.mood;
    U.uDawn.value = ctx.env.dawn;
  };
}
