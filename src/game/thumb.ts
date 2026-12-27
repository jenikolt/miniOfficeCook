// Портрет предмета для ячейки подноса: снимаем саму модель при свете сцены, без новых шейдеров.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
const SIZE = 96,
  LAYER = 5,
  cache = new Map<string, string>();
let target: THREE.WebGLRenderTarget | null = null,
  cam: THREE.OrthographicCamera | null = null;
/** key меняется, когда предмет выглядит иначе. Возвращает картинку или '' — тогда хватает подписи. */
export function thumb(ctx: Ctx, obj: THREE.Object3D, key: number): string {
  const id = `${obj.uuid}:${key}`,
    old = cache.get(id);
  if (old !== undefined) return old;
  const { scene, renderer: r } = ctx,
    box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return '';
  target ??= new THREE.WebGLRenderTarget(SIZE, SIZE, { colorSpace: THREE.NoColorSpace });
  cam ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 6);
  const c = box.getCenter(new THREE.Vector3()),
    k = box.getSize(new THREE.Vector3()).length() * 0.46;
  Object.assign(cam, { left: -k, right: k, top: k, bottom: -k });
  cam.position.copy(c).add(new THREE.Vector3(0.35, 0.75, 1.6));
  cam.lookAt(c);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.layers.set(LAYER);
  const lights: THREE.Object3D[] = [];
  scene.traverse(o => void ((o as THREE.Light).isLight && lights.push(o)));
  obj.updateMatrixWorld(true);
  const both = (on: boolean) => {
      for (const l of lights) on ? l.layers.enable(LAYER) : l.layers.disable(LAYER);
      obj.traverse(o => (on ? o.layers.enable(LAYER) : o.layers.disable(LAYER)));
    },
    bg = scene.background,
    was = r.getRenderTarget(),
    alpha = r.getClearAlpha(),
    shadow = r.shadowMap.needsUpdate;
  let url = '';
  try {
    both(true);
    scene.background = null;
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(target);
    r.setClearAlpha(0);
    r.clear();
    r.render(scene, cam);
    const px = new Uint8Array(SIZE * SIZE * 4),
      cv = document.createElement('canvas');
    r.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
    cv.width = cv.height = SIZE;
    const g = cv.getContext('2d')!,
      img = g.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const a = ((SIZE - 1 - y) * SIZE + x) * 4,
          b = (y * SIZE + x) * 4;
        // цель линейная: переводим в экранную яркость сами
        for (let i = 0; i < 3; i++) img.data[b + i] = Math.pow(px[a + i] / 255, 1 / 2.2) * 255;
        img.data[b + 3] = px[a + 3];
      }
    g.putImageData(img, 0, 0);
    url = cv.toDataURL();
  } catch (e) {
    console.warn('Портрет предмета', e);
  } finally {
    both(false);
    scene.background = bg;
    r.setRenderTarget(was);
    r.setClearAlpha(alpha);
    r.shadowMap.needsUpdate = shadow;
  }
  if (cache.size > 60) cache.clear();
  cache.set(id, url);
  return url;
}
