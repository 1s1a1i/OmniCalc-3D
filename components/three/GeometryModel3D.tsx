"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import type { ShapeId } from "@/engines/geometry";

function ShapeMesh({ shape, params }: { shape: ShapeId; params: Record<string, number> }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.35;
  });

  const scale = 0.38;
  const r = Math.max(0.4, (params.r ?? 3) * scale);
  const h = Math.max(0.5, (params.h ?? 5) * scale);
  const a = Math.max(0.4, (params.a ?? 4) * scale);
  const b = Math.max(0.4, (params.b ?? 3) * scale);
  const c = Math.max(0.4, (params.c ?? 2) * scale);

  return (
    <mesh ref={ref}>
      {shape === "sphere" && <sphereGeometry args={[r, 32, 24]} />}
      {shape === "hemisphere" && <sphereGeometry args={[r, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />}
      {shape === "cube" && <boxGeometry args={[a, a, a]} />}
      {shape === "cuboid" && <boxGeometry args={[a, h, b]} />}
      {shape === "cylinder" && <cylinderGeometry args={[r, r, h, 32]} />}
      {shape === "cone" && <coneGeometry args={[r, h, 32]} />}
      {shape === "pyramid" && <coneGeometry args={[a * 0.72, h, 4]} />}
      {shape === "ellipsoid" && <sphereGeometry args={[1, 32, 24]} />}
      {shape === "circle" && <cylinderGeometry args={[r, r, 0.08, 48]} />}
      {shape === "rectangle" && <boxGeometry args={[a, 0.08, b]} />}
      {shape === "square" && <boxGeometry args={[a, 0.08, a]} />}
      {shape === "triangle" && <coneGeometry args={[a * 0.65, h, 3]} />}
      {shape === "trapezoid" && <cylinderGeometry args={[b * 0.5, a * 0.5, 0.1, 4]} />}
      <meshStandardMaterial
        color="#8b5cf6"
        emissive="#22d3ee"
        emissiveIntensity={0.22}
        roughness={0.25}
        metalness={0.55}
        wireframe={false}
        transparent
        opacity={0.82}
      />
    </mesh>
  );
}

export function GeometryModel3D({ shape, params }: { shape: ShapeId; params: Record<string, number> }) {
  return (
    <div className="w-full h-[290px] rounded-xl overflow-hidden bg-black/40 border border-white/10">
      <Canvas camera={{ position: [3.2, 2.4, 3.6], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 6, 4]} intensity={1.2} color="#e0f2fe" />
        <pointLight position={[-4, -3, -2]} intensity={0.8} color="#a855f7" />
        <gridHelper args={[8, 12, "#38bdf8", "#1e293b"]} position={[0, -1.3, 0]} />
        <ShapeMesh shape={shape} params={params} />
        <OrbitControls enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
}
