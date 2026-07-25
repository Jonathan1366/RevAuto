"use client";

import { ContactShadows, PresentationControls, RoundedBox } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";

type Point3 = [number, number, number];

function Wheel({ position, side }: { position: Point3; side: 1 | -1 }) {
  return (
    <group position={position}>
      <mesh castShadow rotation={[0, 0, 0]}>
        <torusGeometry args={[0.37, 0.115, 18, 42]} />
        <meshStandardMaterial color="#080a0d" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0, 0.012 * side]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.245, 0.245, 0.12, 32]} />
        <meshStandardMaterial color="#8f9aa3" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0, 0.082 * side]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.13, 24]} />
        <meshStandardMaterial color="#20262c" metalness={0.75} roughness={0.25} />
      </mesh>
      {Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2;
        return (
          <mesh
            key={angle}
            position={[Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, 0.15 * side]}
            rotation={[0, 0, angle]}
            scale={[0.11, 0.025, 0.018]}
          >
            <boxGeometry />
            <meshStandardMaterial color="#d5dde3" metalness={0.9} roughness={0.2} />
          </mesh>
        );
      })}
    </group>
  );
}

function Lamp({
  position,
  color,
  scale,
}: {
  position: Point3;
  color: string;
  scale: Point3;
}) {
  return (
    <RoundedBox position={position} args={[1, 1, 1]} radius={0.16} scale={scale}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3.5} toneMapped={false} />
    </RoundedBox>
  );
}

function SideDetails({ side }: { side: 1 | -1 }) {
  const z = 0.936 * side;
  return (
    <group>
      <mesh position={[-0.3, 0.88, z]} scale={[1.72, 0.018, 0.018]}>
        <boxGeometry />
        <meshStandardMaterial color="#c7d0d6" metalness={0.95} roughness={0.16} />
      </mesh>
      <mesh position={[-0.15, 0.59, z + 0.004 * side]} scale={[1.78, 0.012, 0.012]}>
        <boxGeometry />
        <meshStandardMaterial color="#aeb8c0" metalness={0.88} roughness={0.2} />
      </mesh>
      {[-0.65, 0.3].map((x) => (
        <RoundedBox
          key={x}
          position={[x, 1.14, z + 0.01 * side]}
          args={[0.24, 0.035, 0.025]}
          radius={0.03}
        >
          <meshStandardMaterial color="#dce5ea" metalness={0.85} roughness={0.2} />
        </RoundedBox>
      ))}
      <mesh position={[0.76, 1.28, z + 0.105 * side]} rotation={[0.18 * side, 0, 0]} scale={[0.26, 0.1, 0.16]}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshPhysicalMaterial color="#dfe8ec" metalness={0.72} roughness={0.2} clearcoat={1} />
      </mesh>
    </group>
  );
}

function BydM6Model() {
  const paint = "#e8edf0";
  const glass = "#142536";

  return (
    <group rotation={[0, -0.58, 0]} position={[0, -0.37, 0]} scale={0.92}>
      <RoundedBox position={[0, 0.63, 0]} args={[4.5, 0.78, 1.86]} radius={0.22} castShadow>
        <meshPhysicalMaterial color={paint} metalness={0.72} roughness={0.18} clearcoat={1} clearcoatRoughness={0.12} />
      </RoundedBox>

      <RoundedBox position={[-0.25, 1.18, 0]} args={[3.15, 1.05, 1.72]} radius={0.25} castShadow>
        <meshPhysicalMaterial color={paint} metalness={0.68} roughness={0.18} clearcoat={1} />
      </RoundedBox>

      <RoundedBox position={[1.43, 0.98, 0]} args={[1.18, 0.32, 1.76]} radius={0.16} castShadow>
        <meshPhysicalMaterial color={paint} metalness={0.72} roughness={0.17} clearcoat={1} />
      </RoundedBox>

      <mesh position={[0.04, 1.73, 0]} scale={[1.44, 0.045, 0.76]}>
        <boxGeometry />
        <meshPhysicalMaterial color="#101b26" metalness={0.25} roughness={0.12} clearcoat={1} />
      </mesh>

      <RoundedBox position={[0.83, 1.37, 0]} args={[0.58, 0.8, 1.69]} radius={0.12}>
        <meshPhysicalMaterial color={glass} metalness={0.38} roughness={0.08} clearcoat={1} />
      </RoundedBox>

      {([1, -1] as const).map((side) => (
        <group key={side}>
          <RoundedBox position={[-0.34, 1.39, 0.874 * side]} args={[1.72, 0.62, 0.035]} radius={0.08}>
            <meshPhysicalMaterial color={glass} metalness={0.42} roughness={0.08} clearcoat={1} />
          </RoundedBox>
          <RoundedBox position={[-1.34, 1.37, 0.864 * side]} args={[0.58, 0.58, 0.034]} radius={0.08}>
            <meshPhysicalMaterial color="#1b2d3b" metalness={0.38} roughness={0.09} clearcoat={1} />
          </RoundedBox>
          <mesh position={[-0.96, 1.38, 0.9 * side]} scale={[0.022, 0.34, 0.027]}>
            <boxGeometry />
            <meshStandardMaterial color="#090d12" />
          </mesh>
          <mesh position={[0.33, 1.4, 0.9 * side]} scale={[0.026, 0.35, 0.027]}>
            <boxGeometry />
            <meshStandardMaterial color="#090d12" />
          </mesh>
          <SideDetails side={side} />
        </group>
      ))}

      <RoundedBox position={[-1.78, 1.28, 0]} args={[0.3, 0.72, 1.63]} radius={0.09}>
        <meshPhysicalMaterial color="#172735" metalness={0.35} roughness={0.1} clearcoat={1} />
      </RoundedBox>

      <RoundedBox position={[2.18, 0.72, 0]} args={[0.075, 0.42, 1.42]} radius={0.04}>
        <meshStandardMaterial color="#182027" metalness={0.7} roughness={0.28} />
      </RoundedBox>
      <mesh position={[2.225, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.14, 0.025, 12, 30]} />
        <meshStandardMaterial color="#cbd4da" metalness={0.95} roughness={0.15} />
      </mesh>
      <Lamp position={[2.22, 1.01, 0.58]} color="#eaf8ff" scale={[0.08, 0.13, 0.42]} />
      <Lamp position={[2.22, 1.01, -0.58]} color="#eaf8ff" scale={[0.08, 0.13, 0.42]} />
      <mesh position={[2.225, 0.42, 0]} scale={[0.018, 0.12, 0.42]}>
        <boxGeometry />
        <meshStandardMaterial color="#050709" />
      </mesh>
      <mesh position={[2.247, 0.43, 0]} scale={[0.012, 0.085, 0.3]}>
        <boxGeometry />
        <meshStandardMaterial color="#edf4f8" />
      </mesh>

      <Lamp position={[-2.22, 1.0, 0.64]} color="#ff354d" scale={[0.08, 0.18, 0.32]} />
      <Lamp position={[-2.22, 1.0, -0.64]} color="#ff354d" scale={[0.08, 0.18, 0.32]} />
      <mesh position={[-2.24, 1.01, 0]} scale={[0.016, 0.04, 0.42]}>
        <boxGeometry />
        <meshStandardMaterial color="#ff2a44" emissive="#ff203b" emissiveIntensity={2.8} toneMapped={false} />
      </mesh>
      <mesh position={[-2.25, 0.45, 0]} scale={[0.012, 0.085, 0.3]}>
        <boxGeometry />
        <meshStandardMaterial color="#edf4f8" />
      </mesh>

      {([
        [-1.38, 0.34, 0.96, 1],
        [1.37, 0.34, 0.96, 1],
        [-1.38, 0.34, -0.96, -1],
        [1.37, 0.34, -0.96, -1],
      ] as const).map(([x, y, z, side]) => (
        <Wheel key={`${x}-${z}`} position={[x, y, z]} side={side} />
      ))}

      {([-0.72, 0.56] as const).map((x) => (
        <group key={x}>
          <mesh position={[x, 1.78, 0.62]} scale={[0.72, 0.025, 0.025]}>
            <boxGeometry />
            <meshStandardMaterial color="#424c55" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[x, 1.78, -0.62]} scale={[0.72, 0.025, 0.025]}>
            <boxGeometry />
            <meshStandardMaterial color="#424c55" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Vehicle3D() {
  return (
    <div className="vehicle-3d" aria-label="Model 3D BYD M6">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [5.4, 2.8, 6.3], fov: 34 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={1.55} />
        <hemisphereLight color="#eff8ff" groundColor="#07111c" intensity={2.2} />
        <spotLight position={[4.5, 7, 5]} intensity={55} angle={0.45} penumbra={0.9} color="#e8f6ff" castShadow />
        <pointLight position={[-4, 2, -4]} intensity={18} color="#188cff" />
        <Suspense fallback={null}>
          <PresentationControls global rotation={[0, -0.12, 0]} polar={[-0.08, 0.2]} azimuth={[-0.75, 0.75]} snap>
            <BydM6Model />
          </PresentationControls>
          <ContactShadows position={[0, -0.4, 0]} opacity={0.58} scale={7.5} blur={2.4} far={3.5} />
        </Suspense>
      </Canvas>
      <div className="vehicle-model-label">
        <strong>BYD M6</strong>
        <span>ELECTRIC MPV · 3D INSPECTION</span>
      </div>
      <span className="drag-hint">GESER UNTUK MELIHAT · MODEL 3D</span>
    </div>
  );
}
