import {
  LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, NoToneMapping, OrthographicCamera, Scene,
  TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { buildPlate, corners, type LayerName } from './geometry';
import { plateMaterial, type Uniforms } from './material';
import type { Light, Pose } from './pose';

const RAD = Math.PI / 180;

export type Tilt = { yaw: number; pitch: number };
const EVEN: Light = { lead: [1, 1, 1], band: [0, 0] };

export type Stage = Awaited<ReturnType<typeof createStage>>;

export async function createStage(canvas: HTMLCanvasElement, engravingUrl: string) {
  const mask = await new TextureLoader().loadAsync(engravingUrl);
  mask.colorSpace = NoColorSpace;
  mask.flipY = false;
  mask.minFilter = LinearMipmapLinearFilter;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  } catch (error) {
    mask.dispose();
    throw error;
  }
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0, 0);
  mask.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const uniforms: Uniforms = {
    uView: { value: new Vector3() },
    uTurn: { value: new Vector2() },
    uGap: { value: 0 },
    uStage: { value: 0 },
    uLead: { value: new Vector3(1, 1, 1) },
    uBand: { value: new Vector2() },
    uMask: { value: mask },
  };
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 12);
  const solid = buildPlate();
  const pierced = buildPlate({ aperture: true });

  const plate = (layer: LayerName, order: number, defines: Record<string, string> = {}) => {
    const mesh = new Mesh(layer === 'engraving' ? pierced : solid, [
      plateMaterial(layer, uniforms, defines),
      plateMaterial(layer, uniforms, { ...defines, EDGE: '' }),
    ]);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const base = plate('graphite', 0);
  const middle = plate('engraving', 1);
  const inner = plate('glass', 2, { INNER: '' });
  const cap = plate('glass', 3);

  let size = '';

  return {
    renderer,
    resize(side: number, ratio: number) {
      if (size === (size = `${side},${ratio}`)) return;
      renderer.setPixelRatio(ratio);
      renderer.setSize(side, side, false);
    },
    /** `progress` only shifts emphasis between plates; the pose carries the geometry. */
    draw(pose: Pose, progress: number, tilt: Tilt = { yaw: 0, pitch: 0 }, light = EVEN) {
      const theta = (pose.theta + tilt.yaw) * RAD;
      const phi = (pose.phi + tilt.pitch) * RAD;
      const view = uniforms.uView.value as Vector3;
      view.set(Math.sin(theta) * Math.cos(phi), Math.sin(phi), Math.cos(theta) * Math.cos(phi));
      (uniforms.uTurn.value as Vector2).set(Math.cos(theta), Math.sin(theta));
      uniforms.uGap.value = pose.gap;
      uniforms.uStage.value = progress;
      (uniforms.uLead.value as Vector3).set(...light.lead);
      (uniforms.uBand.value as Vector2).set(...light.band);
      base.position.y = -pose.gap;
      cap.position.y = inner.position.y = pose.gap;

      const reach = 0.5 / pose.scale;
      camera.left = camera.bottom = -reach;
      camera.right = camera.top = reach;
      camera.position.copy(view).multiplyScalar(6);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return !renderer.getContext().isContextLost();
    },
    anchors: (side: number, pose: Pose, tilt: Tilt) =>
      corners(side, { ...pose, theta: pose.theta + tilt.yaw, phi: pose.phi + tilt.pitch }),
    dispose() {
      for (const mesh of [base, middle, inner, cap]) for (const m of mesh.material) m.dispose();
      solid.dispose();
      pierced.dispose();
      mask.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
}
