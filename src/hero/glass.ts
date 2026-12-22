import {
  BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace,
  Mesh, NoBlending, NoColorSpace, OrthographicCamera, RawShaderMaterial, Scene, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three';
import type { Bead } from './drop';
import type { Shape } from './figure';
import { fragment, vertex } from './shader';
import { drawWall, type Layout } from './wall';

export type Look = { written: number; pull: number };

/** How far beyond the glass its shadow and pull can reach. */
const REACH = 60;

export function createGlass(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, stencil: false });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0, 0);
  let broken = false;
  renderer.debug.onShaderError = () => (broken = true);

  const uniforms = {
    uWall: { value: null as CanvasTexture | null },
    uSize: { value: new Vector2() },
    uDots: { value: new Vector2() },
    uFrame: { value: new Vector3() },
    uCalm: { value: new Vector4() },
    uCell: { value: new Vector2() },
    uTop: { value: 0 },
    uTube: { value: Array.from({ length: 8 }, () => new Vector4()) },
    uRound: { value: Array.from({ length: 8 }, () => new Vector2()) },
    uReach: { value: new Vector4() },
    uDrop: { value: new Vector4() },
    uWay: { value: new Vector2(1, 0) },
    uHead: { value: new Vector4() },
    uRing: { value: new Vector3() },
    uLoose: { value: 0 },
    uWritten: { value: 1 },
    uPull: { value: 0 },
  };
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms, blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene().add(mesh);
  const camera = new OrthographicCamera();

  return {
    renderer,
    lay(layout: Layout, copy: HTMLElement, top: number) {
      const sheet = document.createElement('canvas');
      drawWall(sheet, layout, copy);
      uniforms.uWall.value?.dispose();
      const wall = new CanvasTexture(sheet);
      wall.colorSpace = NoColorSpace;
      wall.flipY = false;
      wall.minFilter = LinearMipmapLinearFilter;
      wall.magFilter = LinearFilter;
      wall.onUpdate = () => (sheet.width = sheet.height = 0);
      uniforms.uWall.value = wall;
      const { width, height, x, y, unit, grid, calm } = layout;
      uniforms.uSize.value.set(width, height);
      uniforms.uFrame.value.set(x, y, unit);
      uniforms.uCell.value.set(grid.w * unit, grid.h * unit);
      uniforms.uCalm.value.set(calm.left, calm.top, calm.right, calm.bottom);
      uniforms.uTop.value = top;
    },
    size(width: number, height: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      uniforms.uDots.value.set(canvas.width, canvas.height);
    },
    draw({ head, tubes, loose }: Shape, drop: Bead, look: Look) {
      tubes.forEach(({ a, b, ra, rb }, i) => {
        uniforms.uTube.value[i].set(a[0], a[1], b[0], b[1]);
        uniforms.uRound.value[i].set(ra, rb);
      });
      const parts = [
        [...head.at, Math.max(head.rx, head.ry) + head.r], [...drop.at, Math.max(drop.long, 0)],
        ...tubes.flatMap(({ a, b, ra, rb }) => [[...a, ra], [...b, rb]]),
      ];
      const edge = (axis: 0 | 1, way: 1 | -1) => way * (Math.max(...parts.map((p) => way * p[axis] + p[2])) + REACH);
      uniforms.uReach.value.set(edge(0, -1), edge(1, -1), edge(0, 1), edge(1, 1));
      uniforms.uDrop.value.set(drop.at[0], drop.at[1], drop.long, drop.wide);
      uniforms.uWay.value.set(Math.cos(drop.way), Math.sin(drop.way));
      uniforms.uHead.value.set(head.at[0], head.at[1], head.rx, head.ry);
      uniforms.uRing.value.set(Math.cos(head.turn), Math.sin(head.turn), head.r);
      uniforms.uLoose.value = loose;
      uniforms.uWritten.value = look.written;
      uniforms.uPull.value = look.pull;
      renderer.render(scene, camera);
      canvas.dispatchEvent(new Event('drawn'));
      return !broken && !renderer.getContext().isContextLost();
    },
    dispose() {
      uniforms.uWall.value?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
}

export type Glass = ReturnType<typeof createGlass>;
