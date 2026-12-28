"use client";

import { useEffect, useRef, useState } from "react";
import type { InstancedMesh as InstancedMeshType } from "three";

export type Tile = "unseen" | "answered" | "missed" | "marked";
const COLORS: Record<Tile, string> = { unseen: "#ffffff", answered: "#1fa866", missed: "#e2503d", marked: "#6e24f0" };

interface Props {
  tiles: Tile[];
  cols: number;
  label: string;
  /** Plays a candidate moving through the paper. */
  simulate?: boolean;
  /** Sends one ripple across the board. */
  celebrate?: boolean;
  className?: string;
}

/** The exam's question palette as a board of numbered keys. */
export default function Palette3D({ tiles, cols, label, simulate, celebrate, className }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  // The board is rebuilt only when the paper itself changes.
  const signature = tiles.join(",");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = () => {}, dead = false;
    (async () => {
      const THREE = await import("three");
      const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      if (dead) return;
      const start = signature.split(",") as Tile[], n = start.length, rows = Math.ceil(n / cols);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.domElement.style.display = "block";
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.append(renderer.domElement);

      const scene = new THREE.Scene(), board = new THREE.Group();
      scene.add(board);
      scene.add(new THREE.HemisphereLight("#ffffff", "#c9b5ef", 2.1));
      const sun = new THREE.DirectionalLight("#ffffff", 2.2);
      const span = Math.max(cols, rows);
      sun.position.set(-span * 0.5, span, span * 0.35);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 5;
      Object.assign(sun.shadow.camera, { left: -span * 0.8, right: span * 0.8, top: span * 0.8, bottom: -span * 0.8, far: span * 4 });
      scene.add(sun);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 4, span * 4), new THREE.ShadowMaterial({ color: "#3b1f8a", opacity: 0.22 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.36;
      floor.receiveShadow = true;
      board.add(floor);

      const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.88, 0.42, 0.88, 4, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.42 }), n);
      keys.castShadow = keys.receiveShadow = true;
      board.add(keys);

      // One texture holds every number; each instance reads its own cell.
      const side = Math.ceil(Math.sqrt(n)), px = 96, sheet = document.createElement("canvas");
      sheet.width = sheet.height = side * px;
      const g = sheet.getContext("2d")!;
      g.font = `800 ${px * 0.42}px ${getComputedStyle(document.body).fontFamily}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#fff";
      const cells = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const x = i % side, y = Math.floor(i / side);
        g.fillText(String(i + 1), (x + 0.5) * px, (y + 0.52) * px);
        cells.set([x / side, 1 - (y + 1) / side], i * 2);
      }
      const map = new THREE.CanvasTexture(sheet);
      map.anisotropy = 8;
      const face = new THREE.PlaneGeometry(0.88, 0.88).rotateX(-Math.PI / 2).translate(0, 0.216, 0);
      face.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
      const ink = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      ink.onBeforeCompile = (s) => {
        s.vertexShader = `attribute vec2 aCell;\n${s.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>\n vMapUv = uv / ${side.toFixed(1)} + aCell;`)}`;
      };
      const nums = new THREE.InstancedMesh(face, ink, n);
      nums.frustumCulled = keys.frustumCulled = false;
      board.add(nums);

      const state = [...start], color = start.map((t) => new THREE.Color(COLORS[t])), target = color.map((c) => c.clone());
      const spin = new Float32Array(n), lift = new Float32Array(n);
      const white = new THREE.Color("#ffffff"), dark = new THREE.Color("#4b3a86");
      const setTile = (i: number, t: Tile) => {
        state[i] = t;
        target[i].set(COLORS[t]);
        if (still) color[i].copy(target[i]);
        else spin[i] = Math.PI * 2;
      };

      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 400);
      const resize = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        const t = Math.tan((camera.fov * Math.PI) / 360);
        const wide = (cols + rows * 0.45) * 0.56, tall = (rows + cols * 0.4) * 0.46;
        const d = Math.max(wide / (t * camera.aspect), tall / t);
        camera.position.set(0, d * 0.8, d * 0.62);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        draw(0);
      };

      const pointer = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), up = new THREE.Vector3();
      let inside = false;
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        inside = true;
      };
      const leave = () => {
        inside = false;
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);

      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), axis = new THREE.Vector3(1, 0, 0);
      const baseY = -0.38;
      let clock = 0, wave = celebrate && !still ? 0 : 99;
      board.rotation.y = baseY;

      function draw(dt: number) {
        clock += dt;
        wave += dt;
        const tilt = inside && !still ? pointer.x * 0.12 : 0;
        board.rotation.y += (baseY + tilt - board.rotation.y) * Math.min(1, dt * 4);
        board.rotation.x += ((inside && !still ? -pointer.y * 0.07 : 0) - board.rotation.x) * Math.min(1, dt * 4);
        board.updateMatrixWorld();
        let hx = 99, hz = 99;
        if (inside && !still) {
          ray.setFromCamera(pointer, camera);
          up.set(0, 1, 0).applyQuaternion(board.quaternion);
          plane.setFromNormalAndCoplanarPoint(up, board.position);
          if (ray.ray.intersectPlane(plane, hit)) {
            board.worldToLocal(hit);
            hx = hit.x;
            hz = hit.z;
          }
        }
        const ease = Math.min(1, dt * 7);
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = Math.floor(i / cols), x = c - (cols - 1) / 2, z = r - (rows - 1) / 2;
          const near = Math.max(0, 1 - Math.hypot(x - hx, z - hz) / 2.4);
          const ripple = Math.max(0, 1 - Math.abs(Math.hypot(c, rows - r) - wave * 11) / 2.2);
          const idle = still ? 0 : Math.sin(clock * 0.9 + c * 0.45 + r * 0.6) * 0.05;
          lift[i] += (near * 0.55 + ripple * 1.1 + (state[i] === "unseen" ? 0 : 0.1) - lift[i]) * ease;
          spin[i] += -spin[i] * Math.min(1, dt * 4.5);
          color[i].lerp(target[i], ease);
          pos.set(x, lift[i] + idle + Math.sin(Math.min(Math.PI, spin[i] / 2)) * 0.9, z);
          m.compose(pos, q.setFromAxisAngle(axis, spin[i]), one);
          keys.setMatrixAt(i, m);
          nums.setMatrixAt(i, m);
          keys.setColorAt(i, color[i]);
          nums.setColorAt(i, state[i] === "unseen" ? dark : white);
        }
        for (const mesh of [keys, nums] as InstancedMeshType[]) {
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }
        renderer.render(scene, camera);
      }

      let frame = 0, last = 0, next = 0.8, cursor = start.indexOf("unseen");
      const loop = (t: number) => {
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (simulate && clock > next) {
          next = clock + 0.35 + Math.random() * 0.45;
          if (cursor < 0 || cursor >= n) {
            for (let i = 0; i < n; i++) setTile(i, "unseen");
            cursor = 0;
            next = clock + 1.6;
          } else {
            const roll = Math.random();
            setTile(cursor++, roll < 0.72 ? "answered" : roll < 0.88 ? "missed" : "marked");
          }
        }
        draw(dt);
        frame = requestAnimationFrame(loop);
      };
      const watch = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        if (e.isIntersecting && !still) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        }
      });
      const size = new ResizeObserver(resize);
      size.observe(el);
      watch.observe(el);
      stop = () => {
        cancelAnimationFrame(frame);
        watch.disconnect();
        size.disconnect();
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        for (const o of [keys, nums, floor]) {
          o.geometry.dispose();
          (o.material as { dispose(): void }).dispose();
        }
        map.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => !dead && setFlat(true));
    return () => {
      dead = true;
      stop();
    };
  }, [signature, cols, simulate, celebrate]);

  return (
    <div ref={host} role="img" aria-label={label} className={className}>
      {flat && (
        <div className="grid h-full content-center gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {tiles.map((t, i) => (
            <span key={i} className="aspect-square rounded border border-line" style={{ background: COLORS[t] }} />
          ))}
        </div>
      )}
    </div>
  );
}
