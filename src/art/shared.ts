// Общие величины света: один массив vec4 на все материалы, фон, пятна и вид из окна. Меняет lights.ts раз в кадр, шейдеры читают.
import * as THREE from 'three';
/** Вектор, который не копируется при клонировании униформ: все материалы смотрят на одну ячейку. */
class Cell extends THREE.Vector4 {
  override clone(): this {
    return this;
  }
}
/** ENV: утро 0..1, рассвет 0..1, гирлянда 0..1, время. FILL: направление мягкого света спереди, сила; FCOL: его цвет.
 * LAMP: лампа над столом, сила; LCOL: её цвет, яркость офисных светильников. WIN: цвет света из окон, сила.
 * TREE: середина ёлки, сила гирлянды. BULB: лампочки холодильников: насколько открыты левый и правый, свет у ночи, микроволновка 0..1.
 * ETINT: оттенок отражений. */
export const A = { ENV: 0, FILL: 1, FCOL: 2, LAMP: 3, LCOL: 4, WIN: 5, TREE: 6, BULB: 7, ETINT: 8 } as const;
export const ART = Array.from({ length: 9 }, () => new Cell());
export const artUniform = { value: ART };
/** Текстура, которую не клонируют вместе с униформами. */
export function sharedTexture(t: THREE.Texture | null, color = false) {
  if (t) {
    t.clone = () => t as never;
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return t;
}
/** Белая точка вместо отсутствующей карты. */
let dot: THREE.DataTexture | null = null;
export function blank() {
  if (!dot) {
    dot = new THREE.DataTexture(new Uint8Array([128, 128, 204, 255]), 1, 1);
    dot.needsUpdate = true;
    dot.clone = () => dot as never;
  }
  return dot;
}
