"use client";

import type { ThreeElements } from "@react-three/fiber";
import { NODE } from "@/lib/rooms/nodes";

// Phase 1 stand-in geometry ported from the taster; Phase 3 swaps in the Blender GLB.
// Every contract node in lib/rooms/nodes.ts is present and named.

type MeshProps = ThreeElements["mesh"];
type V3 = [number, number, number];

function Box({ size, color, roughness = 0.8, ...props }: MeshProps & { size: V3; color: string; roughness?: number }) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function Cyl({ dims, color, ...props }: MeshProps & { dims: [number, number, number, number?]; color: string }) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <cylinderGeometry args={dims} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

const SKIN = "#e2b48f";
const HAIR = "#1b1411";

function Figure({ kind }: { kind: "suit" | "hoodie" }) {
  const seated = kind === "hoodie";
  const top = seated ? "#e3a83b" : "#27304a";
  const pants = seated ? "#34466e" : "#232634";
  const hip = seated ? 0.62 : 0.8;
  return (
    <group>
      {[-1, 1].map((s) =>
        seated ? (
          <group key={s}>
            <mesh castShadow position={[0.13 * s, hip, 0.2]} rotation-x={Math.PI / 2}>
              <capsuleGeometry args={[0.11, 0.34, 4, 12]} />
              <meshStandardMaterial color={pants} />
            </mesh>
            <mesh castShadow position={[0.13 * s, 0.36, 0.44]}>
              <capsuleGeometry args={[0.1, 0.36, 4, 12]} />
              <meshStandardMaterial color={pants} />
            </mesh>
          </group>
        ) : (
          <mesh key={s} castShadow position={[0.13 * s, 0.43, 0]}>
            <capsuleGeometry args={[0.11, 0.52, 4, 12]} />
            <meshStandardMaterial color={pants} />
          </mesh>
        ),
      )}
      <group position={[0, hip, 0]}>
        <mesh castShadow position={[0, 0.38, 0]}>
          <capsuleGeometry args={[0.27, 0.32, 4, 12]} />
          <meshStandardMaterial color={top} roughness={0.9} />
        </mesh>
        {!seated && (
          <>
            {/* shirt, tie, lanyard badge */}
            <Box size={[0.17, 0.3, 0.02]} color="#ffffff" position={[0, 0.5, 0.26]} />
            <Box size={[0.06, 0.26, 0.02]} color="#b8323a" position={[0, 0.48, 0.275]} />
            <Box size={[0.15, 0.2, 0.02]} color="#ffffff" position={[0.02, 0.3, 0.29]} />
          </>
        )}
        {[-1, 1].map((s) => (
          <group key={s} position={[0.36 * s, 0.6, 0]} rotation-z={seated ? 0.15 * s : s > 0 ? 1.85 : -0.12} rotation-x={seated ? -1.15 : 0}>
            <mesh castShadow position={[0, -0.25, 0]}>
              <capsuleGeometry args={[0.085, 0.4, 4, 12]} />
              <meshStandardMaterial color={top} />
            </mesh>
            <mesh position={[0, -0.52, 0]}>
              <sphereGeometry args={[0.09, 16, 12]} />
              <meshStandardMaterial color={SKIN} />
            </mesh>
          </group>
        ))}
        <group position={[0, 1.06, 0]} rotation-x={seated ? 0.12 : 0}>
          <mesh castShadow scale={[1, 1.05, 0.98]}>
            <sphereGeometry args={[0.3, 24, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.02, -0.02]} rotation-x={-0.28}>
            <sphereGeometry args={[0.315, 24, 16, 0, Math.PI * 2, 0, 1.2]} />
            <meshStandardMaterial color={HAIR} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.1 * s, 0.03, 0.275]}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshStandardMaterial color="#111111" />
            </mesh>
          ))}
        </group>
      </group>
      {seated && (
        <group>
          {/* office chair */}
          <Box size={[0.56, 0.08, 0.56]} color="#2a2d36" position={[0, 0.5, 0.1]} />
          <Box size={[0.56, 0.62, 0.08]} color="#2a2d36" position={[0, 0.86, -0.22]} />
          <Cyl dims={[0.04, 0.04, 0.45, 8]} color="#555a66" position={[0, 0.25, 0.1]} />
          <Cyl dims={[0.3, 0.3, 0.04, 5]} color="#2a2d36" position={[0, 0.03, 0.1]} />
        </group>
      )}
    </group>
  );
}

function Classroom(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Box size={[9, 0.2, 5.4]} color="#d8b58c" position={[0, -0.1, 2.7]} />
      {/* whiteboard frame, writing surface, tray, markers */}
      <Box size={[3.7, 2.15, 0.08]} color="#b8bcc4" position={[1.1, 1.85, 0.14]} roughness={0.4} />
      <mesh name={NODE.boardSurface} position={[1.1, 1.85, 0.185]}>
        <planeGeometry args={[3.5, 1.95]} />
        <meshStandardMaterial color="#fbfbf7" roughness={0.25} />
      </mesh>
      <Box size={[3.4, 0.06, 0.14]} color="#a0a4ac" position={[1.1, 0.77, 0.23]} />
      {["#c4492f", "#2251a8", "#1f2a44"].map((c, i) => (
        <Cyl key={c} dims={[0.025, 0.025, 0.16, 8]} color={c} position={[0.2 + i * 0.22, 0.82, 0.24]} rotation-z={Math.PI / 2} />
      ))}
      {/* clock */}
      <Cyl name={NODE.clockFace} dims={[0.3, 0.3, 0.05, 32]} color="#ffffff" position={[-2.4, 2.8, 0.14]} rotation-x={Math.PI / 2} />
      {/* teacher desk, books, apple */}
      <Box size={[1.5, 0.08, 0.8]} color="#9a6b45" position={[-3.5, 0.74, 2.4]} />
      {[
        [-4.15, 2.1],
        [-2.85, 2.1],
        [-4.15, 2.7],
        [-2.85, 2.7],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.07, 0.7, 0.07]} color="#7a5236" position={[x, 0.37, z]} />
      ))}
      {["#2251a8", "#c4492f", "#e3a83b"].map((c, i) => (
        <Box key={c} size={[0.42, 0.08, 0.3]} color={c} position={[-3.7, 0.82 + i * 0.085, 2.35]} rotation-y={i * 0.2} />
      ))}
      <mesh castShadow position={[-3.1, 0.87, 2.5]}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshStandardMaterial color="#d2382f" roughness={0.4} />
      </mesh>
      {/* afternoon light shaft from the (off-screen) window */}
      <mesh name={NODE.sunbeam} position={[3.6, 1.6, 3.2]} rotation={[0, 0.5, -0.5]}>
        <boxGeometry args={[0.9, 3.6, 1.4]} />
        <meshBasicMaterial color="#fff2d6" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <group name={NODE.teacherSpot} position={[-2.0, 0, 1.3]} rotation-y={0.46}>
        <Figure kind="suit" />
      </group>
    </group>
  );
}

function Office(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Box size={[9, 0.2, 5.4]} color="#2b3150" position={[0, -0.1, -2.7]} />
      {/* desk */}
      <Box size={[3.8, 0.09, 1.6]} color="#6b4a33" position={[0.3, 0.82, -1.1]} />
      {[
        [-1.5, -0.4],
        [2.1, -0.4],
        [-1.5, -1.8],
        [2.1, -1.8],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.08, 0.78, 0.08]} color="#4d3424" position={[x, 0.39, z]} />
      ))}
      {/* monitor */}
      <Box size={[2.7, 1.6, 0.09]} color="#15171d" position={[0.75, 1.75, -0.62]} roughness={0.3} />
      <mesh name={NODE.monitorSurface} position={[0.75, 1.75, -0.668]} rotation-y={Math.PI}>
        <planeGeometry args={[2.56, 1.46]} />
        <meshBasicMaterial color="#0d1117" />
      </mesh>
      <Box size={[0.12, 0.5, 0.12]} color="#2a2d36" position={[0.75, 1.1, -0.5]} />
      <Box size={[0.6, 0.04, 0.35]} color="#2a2d36" position={[0.75, 0.885, -0.5]} />
      {/* laptop */}
      <group position={[-1.35, 0.87, -1.3]} rotation-y={-Math.PI / 2}>
        <Box size={[0.55, 0.03, 0.38]} color="#9aa1ad" position={[0, 0.015, 0]} roughness={0.35} />
        <group position={[0, 0.19, -0.19]} rotation-x={-0.25}>
          <Box size={[0.55, 0.36, 0.025]} color="#9aa1ad" roughness={0.35} />
          <mesh position={[0, 0, 0.014]}>
            <planeGeometry args={[0.5, 0.31]} />
            <meshBasicMaterial color="#79c0ff" />
          </mesh>
        </group>
      </group>
      {/* coffee */}
      <Cyl name={NODE.mug} dims={[0.08, 0.07, 0.18, 16]} color="#f4f1ea" position={[-1.25, 0.96, -1.78]} />
      {/* lamp */}
      <Cyl dims={[0.03, 0.03, 0.55, 8]} color="#2a2d36" position={[-1.1, 1.14, -0.5]} />
      <mesh position={[-1.1, 1.45, -0.58]} rotation-x={0.5}>
        <coneGeometry args={[0.18, 0.2, 16, 1, true]} />
        <meshStandardMaterial color="#e3a83b" side={2} />
      </mesh>
      {/* plant */}
      <Cyl dims={[0.13, 0.1, 0.22, 12]} color="#c4492f" position={[1.95, 0.98, -0.55]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[1.95 + Math.cos(i * 1.3) * 0.1, 1.2 + (i % 2) * 0.1, -0.55 + Math.sin(i * 1.3) * 0.1]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#3f7d4a" />
        </mesh>
      ))}
      {/* night window with moon */}
      <group name={NODE.officeWindow} position={[-2.2, 2.25, -0.12]}>
        <Box size={[1.3, 1, 0.06]} color="#15171d" />
        <mesh position={[0, 0, -0.04]} rotation-y={Math.PI}>
          <planeGeometry args={[1.18, 0.88]} />
          <meshBasicMaterial color="#23305e" />
        </mesh>
        <mesh position={[0.35, 0.2, -0.05]} rotation-y={Math.PI}>
          <circleGeometry args={[0.12, 20]} />
          <meshBasicMaterial color="#f6e7b0" />
        </mesh>
      </group>
      <group name={NODE.engineerSpot} position={[-2.15, 0, -1.3]} rotation-y={1.72}>
        <Figure kind="hoodie" />
      </group>
    </group>
  );
}

export function PlaceholderRooms({
  onRoomClick,
}: {
  onRoomClick?: (room: "teacher" | "engineer") => void;
}) {
  return (
    <group>
      <group name={NODE.sharedWall}>
        <Box size={[9, 3.6, 0.1]} color="#f3e7d3" position={[0, 1.8, 0.05]} />
        <Box size={[9, 3.6, 0.1]} color="#1e2440" position={[0, 1.8, -0.05]} />
      </group>
      <Classroom onClick={onRoomClick && ((e) => (e.stopPropagation(), onRoomClick("teacher")))} />
      <Office onClick={onRoomClick && ((e) => (e.stopPropagation(), onRoomClick("engineer")))} />

      {/* sun on the classroom side, monitor and lamp glow on the office side */}
      <hemisphereLight args={["#ffffff", "#3a3f55", 1.1]} />
      <directionalLight
        position={[4, 7, 8]}
        intensity={2.2}
        color="#fff0d8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight name={NODE.monitorGlow} position={[0.75, 1.6, -1.6]} color="#6aa8ff" intensity={10} distance={7} />
      <pointLight name={NODE.lampGlow} position={[-1.2, 1.3, -0.8]} color="#ffb36b" intensity={8} distance={5} />
    </group>
  );
}
