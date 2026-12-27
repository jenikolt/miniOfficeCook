// Табло и надписи: маленький холст, перерисовывается только при смене текста.
import * as THREE from 'three';
export function label(w: number, h: number, pw: number, ph: number, bg: string, fg: string) {
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const x = c.getContext('2d')!,
    tex = new THREE.CanvasTexture(c),
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ name: 'screen', map: tex, toneMapped: false }));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let now = '\0';
  return {
    mesh,
    set(t: string) {
      if (t === now) return;
      now = t;
      x.fillStyle = bg;
      x.fillRect(0, 0, pw, ph);
      x.fillStyle = fg;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const lines = t.split('\n');
      let s = (ph * 0.72) / lines.length;
      const font = () => (x.font = `700 ${s}px "Golos Text", sans-serif`);
      font();
      const wide = Math.max(...lines.map(l => x.measureText(l).width));
      if (wide > pw * 0.9) {
        s *= (pw * 0.9) / wide;
        font();
      }
      lines.forEach((l, i) => x.fillText(l, pw / 2, (ph * (i + 0.5)) / lines.length + ph * 0.03));
      tex.needsUpdate = true;
    },
  };
}
