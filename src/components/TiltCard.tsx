"use client";

/** Leans toward the pointer. Children with the `lift` class float above the surface. */
export default function TiltCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`tilt ${className ?? ""}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`);
        e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 9}deg`);
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--rx");
        e.currentTarget.style.removeProperty("--ry");
      }}
    >
      {children}
    </div>
  );
}
