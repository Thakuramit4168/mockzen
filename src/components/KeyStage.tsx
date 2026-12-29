"use client";

import { useEffect, useRef } from "react";
import { CORAL, GREEN, layout, type Layout, PALETTE_START, type Shape, SUN, WHITE } from "@/lib/key-shapes";

const N = 100;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * One hundred numbered keys that build a shape. With one shape they fill this element.
 * With several, the canvas covers the screen and the keys fly between the elements marked
 * `data-slot` inside `slots` as the page scrolls.
 */
export default function KeyStage({ shapes, slots, label, className }: { shapes: Shape[]; slots?: React.RefObject<HTMLElement | null>; label: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null), current = useRef(shapes), refresh = useRef(() => {});
  const signature = JSON.stringify(shapes);
  useEffect(() => {
    current.current = JSON.parse(signature);
    refresh.current();
  }, [signature]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      const [{ RoundedBoxGeometry }, { RoomEnvironment }] = await Promise.all([import("three/examples/jsm/geometries/RoundedBoxGeometry.js"), import("three/examples/jsm/environments/RoomEnvironment.js")]);
      await document.fonts.ready;
      if (dead) return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, slots ? 1.75 : 2));
      renderer.shadowMap.enabled = true;
      renderer.domElement.style.display = "block";
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.append(renderer.domElement);

      const scene = new THREE.Scene(), stage = new THREE.Group(), pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.55;
      scene.add(stage);
      const sun = new THREE.DirectionalLight("#ffffff", 2.1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 4;
      sun.shadow.bias = -0.0006;
      scene.add(sun, sun.target);

      const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.9, 0.9, 0.44, 4, 0.13), new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25 }), N);
      keys.castShadow = keys.receiveShadow = true;
      // One texture holds every number; each instance reads its own cell.
      const px = 96, sheet = document.createElement("canvas"), g = sheet.getContext("2d")!, cells = new Float32Array(N * 2);
      sheet.width = sheet.height = px * 10;
      g.font = `800 ${px * 0.5}px ${getComputedStyle(document.body).fontFamily}`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      g.fillStyle = "#fff";
      for (let i = 0; i < N; i++) {
        g.fillText(String(i + 1), ((i % 10) + 0.5) * px, (Math.floor(i / 10) + 0.67) * px);
        cells.set([(i % 10) / 10, 0.9 - Math.floor(i / 10) / 10], i * 2);
      }
      const map = new THREE.CanvasTexture(sheet);
      map.anisotropy = 8;
      const face = new THREE.PlaneGeometry(0.88, 0.88).translate(0, 0, 0.226);
      face.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
      const ink = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      ink.onBeforeCompile = (s) => {
        s.vertexShader = `attribute vec2 aCell;\n${s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = uv / 10.0 + aCell;")}`;
      };
      const nums = new THREE.InstancedMesh(face, ink, N);
      keys.frustumCulled = nums.frustumCulled = false;
      stage.add(keys, nums);

      // Shapes are rebuilt when the caller changes them or the space changes proportion.
      type Built = Layout & { quat: InstanceType<typeof THREE.Quaternion>[]; tint: InstanceType<typeof THREE.Color>[]; mark: InstanceType<typeof THREE.Color>[]; lean: InstanceType<typeof THREE.Quaternion> };
      const places = () => (slots?.current ? [...slots.current.querySelectorAll<HTMLElement>("[data-slot]")] : [el]);
      let built: Built[] = [], spots = places();
      const build = () => {
        spots = places();
        built = current.current.map((s, i) => {
          const r = spots[i]?.getBoundingClientRect(), l = layout(s, N, !r || r.width > r.height * 1.35), e = new THREE.Euler();
          return {
            ...l,
            quat: l.color.map((_, k) => new THREE.Quaternion().setFromEuler(e.set(l.turn[k * 3], l.turn[k * 3 + 1], l.turn[k * 3 + 2], "YXZ"))),
            tint: l.color.map((c) => new THREE.Color(c)),
            mark: l.ink.map((c) => new THREE.Color(c)),
            lean: new THREE.Quaternion().setFromEuler(e.set(...l.tilt, "XYZ")),
          };
        });
      };
      build();

      const pos = Array.from({ length: N }, () => new THREE.Vector3((Math.random() - 0.5) * 1.5 * built[0].size[0], (Math.random() - 0.5) * 1.5 * built[0].size[1], Math.random() * 4 - 2));
      const rot = pos.map(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)));
      const tint = built[0].tint.map((c) => c.clone()), mark = built[0].mark.map((c) => c.clone());
      const flip = new Float32Array(N), near = new Float32Array(N), live = Array.from({ length: N }, (_, i) => new THREE.Color(PALETTE_START(i)));
      const white = new THREE.Color(WHITE), dark = new THREE.Color("#3a2580");

      const FOV = 24, camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
      const pointer = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
      const move = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      };
      addEventListener("pointermove", move, { passive: true });

      const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), small = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), out = new THREE.Vector3();
      const lean = new THREE.Quaternion(), nudge = new THREE.Quaternion(), e = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), inv = new THREE.Matrix4(), local = new THREE.Ray();
      let clock = 0, W = 0, H = 0, first = true, turnX = 0, turnY = 0;

      const draw = (dt: number) => {
        if (!W || !H) return;
        clock += dt;
        const box = el.getBoundingClientRect(), rects = spots.map((s) => s.getBoundingClientRect()), last = Math.min(built.length, spots.length) - 1;
        // Which two shapes the page is between, and how far across.
        let from = 0, t = 0;
        for (let i = 0; i < last; i++) {
          const here = rects[i].top + rects[i].height / 2, there = rects[i + 1].top + rects[i + 1].height / 2;
          // Slots that sit close together get a shorter flight, so each shape is whole when it reaches the middle.
          const p = clamp(0.5 + (H * 0.5 - ((here + there) / 2 - box.top)) / Math.min(H * 0.62, (there - here) * 0.7));
          if (p > 0) {
            from = i;
            t = p;
          }
        }
        if (still) t = t > 0.5 ? 1 : 0;
        const A = built[from], B = built[Math.min(from + 1, last)], ease = smooth(t);
        const fit = (l: Layout, r: DOMRect) => Math.min(r.width / 2 / l.size[0], r.height / 2 / l.size[1]);
        const ra = rects[from], rb = rects[Math.min(from + 1, last)], mix = (x: number, y: number) => x + (y - x) * ease;
        const scale = mix(fit(A, ra), fit(B, rb));
        stage.position.set(mix(ra.left + ra.width / 2, rb.left + rb.width / 2) - box.left - W / 2, H / 2 - (mix(ra.top + ra.height / 2, rb.top + rb.height / 2) - box.top), 0);
        stage.scale.setScalar(scale);
        const follow = Math.min(1, dt * 3), over = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1 && !still;
        turnX += ((over ? -pointer.y * 0.1 : 0) - turnX) * follow;
        turnY += ((over ? pointer.x * 0.16 : 0) - turnY) * follow;
        stage.quaternion.copy(lean.slerpQuaternions(A.lean, B.lean, ease)).premultiply(nudge.setFromEuler(e.set(turnX, turnY, 0)));
        stage.updateMatrixWorld();
        ray.setFromCamera(pointer, camera);
        local.copy(ray.ray).applyMatrix4(inv.copy(stage.matrixWorld).invert());
        local.direction.normalize();

        const soft = still || first ? 1 : 1 - Math.exp(-dt * 7);
        const wheel = still ? 0 : clock * 0.28;
        for (let i = 0; i < N; i++) {
          // Keys leave one after another, tumbling toward the viewer on the way.
          const k = smooth(clamp(t * 1.55 - (((i * 37) % N) / N) * 0.55)), arc = Math.sin(k * Math.PI);
          a.fromArray(A.at, i * 3);
          qa.copy(A.quat[i]);
          b.fromArray(B.at, i * 3);
          qb.copy(B.quat[i]);
          if (A.spins) {
            a.applyAxisAngle(Y, wheel).multiplyScalar(1 + (still ? 0 : Math.sin(clock * 2.4 + i * 0.5) * 0.035));
            qa.premultiply(q.setFromAxisAngle(Y, wheel));
          }
          if (B.spins && B !== A) {
            b.applyAxisAngle(Y, wheel);
            qb.premultiply(q.setFromAxisAngle(Y, wheel));
          }
          a.lerp(b, k);
          a.x += arc * Math.sin(i * 2.1) * 2.6;
          a.y += arc * Math.cos(i * 1.7) * 2.2;
          a.z += arc * (3 + (i % 5));
          qa.slerp(qb, k).multiply(q.setFromAxisAngle(X, arc * Math.PI * (i % 2 ? 1 : -1)));
          const paletteA = current.current[from]?.kind === "palette";
          if (!still) a.z += Math.sin(clock * 1.1 + (i % 10) * 0.5 + Math.floor(i / 10) * 0.6) * 0.06 * (1 - k);
          // Keys under the pointer rise along the way they face.
          const d = over ? local.distanceToPoint(pos[i]) : 9;
          near[i] += (Math.max(0, 1 - d / 2) - near[i]) * soft;
          flip[i] += -flip[i] * Math.min(1, dt * 4.5);
          pos[i].lerp(a, first && still ? 1 : first ? 0 : soft);
          rot[i].slerp(qa, first && still ? 1 : first ? 0 : soft);
          q.copy(rot[i]).multiply(qb.setFromAxisAngle(X, flip[i]));
          out.set(0, 0, 1).applyQuaternion(rot[i]).multiplyScalar(near[i] * 0.7 + Math.sin(Math.min(Math.PI, flip[i] / 2)) * 0.8).add(pos[i]);
          m.compose(out, q, one);
          keys.setMatrixAt(i, m);
          const shown = (A.bare ? 0 : 1) * (1 - k) + (B.bare ? 0 : 1) * k;
          nums.setMatrixAt(i, shown < 1 ? m.compose(out, q, small.setScalar(Math.max(0.001, shown))) : m);
          // In flight a key changes colour in one step, halfway through its tumble, so no in-between hues appear.
          const late = B !== A && k > 0.5, pace = k > 0 && k < 1 ? 1 : soft;
          tint[i].lerp(late ? B.tint[i] : paletteA ? live[i] : A.tint[i], pace);
          mark[i].lerp(late ? B.mark[i] : paletteA ? (live[i].equals(white) || live[i].getHexString() === SUN.slice(1) ? dark : white) : A.mark[i], pace);
          keys.setColorAt(i, tint[i]);
          nums.setColorAt(i, mark[i]);
        }
        first = false;
        for (const mesh of [keys, nums]) {
          mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor!.needsUpdate = true;
        }
        const reach = scale * 13;
        sun.position.set(stage.position.x - reach * 0.7, stage.position.y + reach, reach * 1.5);
        sun.target.position.copy(stage.position);
        Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 5 });
        sun.shadow.camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };

      const resize = () => {
        W = el.clientWidth;
        H = el.clientHeight;
        if (!W || !H) return;
        // One world unit is one pixel on the plane of the page.
        renderer.setSize(W, H);
        camera.aspect = W / H;
        camera.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        build();
        draw(0);
      };
      let frame = 0, then = 0, next = 1.6, cursor = 46;
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - then) / 1000);
        then = now;
        if (clock > next && current.current[0].kind === "palette") {
          next = clock + 0.3 + Math.random() * 0.4;
          if (cursor >= N) {
            live.forEach((c, i) => {
              c.set(WHITE);
              flip[i] = Math.PI * 2;
            });
            cursor = 0;
            next = clock + 1.6;
          } else {
            const roll = Math.random();
            live[cursor].set(roll < 0.74 ? GREEN : roll < 0.88 ? CORAL : SUN);
            flip[cursor++] = Math.PI * 2;
          }
        }
        draw(dt);
        frame = requestAnimationFrame(loop);
      };
      const onScroll = () => draw(0);
      if (still && slots) addEventListener("scroll", onScroll, { passive: true });
      const watch = new IntersectionObserver(([x]) => {
        cancelAnimationFrame(frame);
        if (x.isIntersecting && !still) {
          then = performance.now();
          frame = requestAnimationFrame(loop);
        }
      });
      refresh.current = () => {
        build();
        if (still) draw(0);
      };
      const size = new ResizeObserver(resize);
      size.observe(el);
      watch.observe(el);
      stop = () => {
        cancelAnimationFrame(frame);
        watch.disconnect();
        size.disconnect();
        removeEventListener("pointermove", move);
        removeEventListener("scroll", onScroll);
        refresh.current = () => {};
        for (const mesh of [keys, nums]) {
          mesh.geometry.dispose();
          mesh.dispose();
        }
        keys.material.dispose();
        ink.dispose();
        map.dispose();
        env.dispose();
        room.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch((e) => console.warn("The 3D keys could not be shown", e));
    return () => {
      dead = true;
      stop();
    };
  }, [slots]);

  return <div ref={host} role="img" aria-label={label} className={className} />;
}
