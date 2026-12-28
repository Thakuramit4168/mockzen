"use client";

import { useEffect, useRef } from "react";

export type OrbMood = "idle" | "thinking" | "speaking" | "listening";
/** Height of the ripples and how fast they travel. */
const ENERGY: Record<OrbMood, [amp: number, speed: number]> = { idle: [0.05, 0.5], thinking: [0.09, 2.2], speaking: [0.2, 2.6], listening: [0.13, 1.3] };

const VERTEX = `
uniform float t, amp;
varying vec3 n, v;
float wave(vec3 p) { return sin(p.x * 3.1 + t) * sin(p.y * 2.7 - t * 1.2) + sin(p.z * 3.7 + t * 0.8) * 0.6; }
void main() {
  vec3 p = normal * (1.0 + amp * wave(normal));
  vec3 a = normalize(cross(normal, vec3(0.31, 0.95, 0.07))), b = cross(normal, a);
  vec3 pa = normalize(normal + a * 0.02), pb = normalize(normal + b * 0.02);
  pa *= 1.0 + amp * wave(pa);
  pb *= 1.0 + amp * wave(pb);
  n = normalMatrix * cross(pa - p, pb - p);
  vec4 m = modelViewMatrix * vec4(p, 1.0);
  v = -m.xyz;
  gl_Position = projectionMatrix * m;
}`;
const FRAGMENT = `
varying vec3 n, v;
void main() {
  vec3 N = normalize(n), V = normalize(v), L = normalize(vec3(-0.5, 0.9, 0.7));
  if (dot(N, V) < 0.0) N = -N;
  float d = max(dot(N, L), 0.0), rim = pow(1.0 - max(dot(N, V), 0.0), 2.2), s = pow(max(dot(reflect(-L, N), V), 0.0), 40.0);
  gl_FragColor = vec4(mix(vec3(0.22, 0.07, 0.62), vec3(0.50, 0.23, 0.97), d) + rim * vec3(0.55, 0.42, 0.75) + s * 0.5, 1.0);
}`;

/** The panel's presence in the room: calm when waiting, lively when speaking. */
export default function VoiceOrb({ mood, className }: { mood: OrbMood; className?: string }) {
  const host = useRef<HTMLDivElement>(null), current = useRef(mood);
  useEffect(() => {
    current.current = mood;
  }, [mood]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      if (dead) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.domElement.style.display = "block";
      el.append(renderer.domElement);
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      camera.position.z = 5.2;
      const geometry = new THREE.IcosahedronGeometry(1, 48);
      const material = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, amp: { value: 0.05 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT });
      const ball = new THREE.Mesh(geometry, material);
      scene.add(ball);
      const size = new ResizeObserver(() => {
        if (!el.clientWidth || !el.clientHeight) return;
        renderer.setSize(el.clientWidth, el.clientHeight);
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      });
      size.observe(el);
      let last = performance.now();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        renderer.setAnimationLoop((now) => {
          const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), [amp, speed] = ENERGY[current.current];
          last = now;
          material.uniforms.t.value += dt * speed;
          material.uniforms.amp.value += (amp - material.uniforms.amp.value) * Math.min(1, dt * 4);
          ball.rotation.y += dt * 0.25;
          renderer.render(scene, camera);
        });
      stop = () => {
        renderer.setAnimationLoop(null);
        size.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => {}); // Decorative: without WebGL the room still works.
    return () => {
      dead = true;
      stop();
    };
  }, []);
  return <div ref={host} aria-hidden className={className} />;
}
