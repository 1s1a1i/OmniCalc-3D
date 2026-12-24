"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useApp } from "@/components/providers/AppProvider";

function WireframeSphere({ position, radius, color, speed }: { position: [number, number, number]; radius: number; color: string; speed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * speed;
    ref.current.rotation.x += delta * speed * 0.45;
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.4 + position[0]) * 0.25;
  });
  return (
    <mesh ref={ref} position={position}>
      <icosahedronGeometry args={[radius, 1]} />
      <meshBasicMaterial color={color} wireframe transparent opacity={0.18} />
    </mesh>
  );
}

function ParticleField({ count = 180 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 26;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.015;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color="#22d3ee" transparent opacity={0.45} sizeAttenuation />
    </points>
  );
}

function CoordinateRing() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.z += delta * 0.08;
  });
  return (
    <mesh ref={ref} rotation={[Math.PI / 2.6, 0.2, 0]} position={[0, -0.5, -5]}>
      <torusGeometry args={[4.4, 0.015, 16, 120]} />
      <meshBasicMaterial color="#8b5cf6" transparent opacity={0.28} />
    </mesh>
  );
}

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
  } catch {
    return false;
  }
}

export function SceneBackground() {
  const { settings } = useApp();
  const [webglOk, setWebglOk] = useState(false);

  useEffect(() => {
    setWebglOk(supportsWebGL());
  }, []);

  if (!settings.enable3DBackground || settings.reducedMotion || settings.animationIntensity === "off" || !webglOk) {
    return (
      <div className="fixed inset-0 -z-10 pointer-events-none grid-bg opacity-60" aria-hidden="true" />
    );
  }

  const particleCount = settings.animationIntensity === "subtle" ? 70 : 180;

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none opacity-85" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "low-power", alpha: true }}
      >
        <ambientLight intensity={0.4} />
        <WireframeSphere position={[-4.8, 1.8, -4]} radius={1.6} color="#8b5cf6" speed={0.14} />
        <WireframeSphere position={[4.8, -1.6, -5]} radius={2.0} color="#3b82f6" speed={0.1} />
        <WireframeSphere position={[0.4, 3.0, -7]} radius={1.1} color="#22d3ee" speed={0.18} />
        <CoordinateRing />
        <ParticleField count={particleCount} />
      </Canvas>
    </div>
  );
}
