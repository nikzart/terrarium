import { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid as DreiGrid, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useGridStore } from '../../store';
import type { Program } from '@shared/types';

// Program Node Component
function ProgramNode({ program }: { program: Program }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const selectedId = useGridStore((state) => state.selectedProgramId);
  const setSelected = useGridStore((state) => state.setSelectedProgram);

  const isSelected = program.id === selectedId;
  const isDead = program.status === 'dead';
  const isEvolving = program.status === 'evolving';

  // Color based on status and fitness
  const color = useMemo(() => {
    if (isDead) return '#666666';
    if (isEvolving) return '#ff6c00';

    const fitness = Math.min(Math.max(program.fitness, 0), 100);
    if (fitness > 70) return '#00ff00';
    if (fitness > 40) return '#00d9ff';
    return '#ffff00';
  }, [program.fitness, program.status, isDead, isEvolving]);

  // Animate
  useFrame((state) => {
    if (!meshRef.current) return;

    // Pulse animation
    const scale = 1 + Math.sin(state.clock.elapsedTime * 2 + program.id.charCodeAt(0)) * 0.1;
    meshRef.current.scale.set(scale, scale, scale);

    // Rotation for evolving programs
    if (isEvolving) {
      meshRef.current.rotation.y += 0.05;
    }

    // Glow effect for selected
    if (isSelected) {
      meshRef.current.rotation.y += 0.02;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[program.position.x, program.position.y + 2, program.position.z]}
      onClick={() => setSelected(program.id)}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isSelected ? 2 : 0.5}
        roughness={0.3}
        metalness={0.8}
      />

      {/* Glow ring for selected */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.5, 2, 32]} />
          <meshBasicMaterial color={color} opacity={0.5} transparent side={THREE.DoubleSide} />
        </mesh>
      )}
    </mesh>
  );
}

// Energy Trail Component
function EnergyTrail({ program }: { program: Program }) {
  const points = useMemo(() => {
    const trailLength = 10;
    const pts = [];
    for (let i = 0; i < trailLength; i++) {
      const offset = i * 0.5;
      pts.push(
        new THREE.Vector3(
          program.position.x,
          program.position.y + 1 - offset * 0.1,
          program.position.z
        )
      );
    }
    return pts;
  }, [program.position]);

  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, [points]);

  return (
    <line geometry={lineGeometry}>
      <lineBasicMaterial color="#00d9ff" opacity={0.3} transparent linewidth={2} />
    </line>
  );
}

// Grid Floor Component
function GridFloor() {
  return (
    <>
      <DreiGrid
        args={[200, 200]}
        cellSize={5}
        cellThickness={0.5}
        cellColor="#00d9ff"
        sectionSize={20}
        sectionThickness={1}
        sectionColor="#00d9ff"
        fadeDistance={150}
        fadeStrength={1}
        position={[0, 0, 0]}
      />

      {/* Additional glow plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial
          color="#00d9ff"
          opacity={0.03}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

// Scene Component
function Scene() {
  const programs = useGridStore((state) => state.programs);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(50, 50, 50);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  const programArray = Array.from(programs.values()).filter(
    (p) => p.status !== 'dead'
  );

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 50, 0]} intensity={0.5} color="#00d9ff" />
      <pointLight position={[50, 20, 50]} intensity={0.3} color="#00d9ff" />
      <pointLight position={[-50, 20, -50]} intensity={0.3} color="#00d9ff" />

      {/* Background */}
      <Stars
        radius={100}
        depth={50}
        count={5000}
        factor={4}
        saturation={0}
        fade
        speed={1}
      />

      {/* Grid */}
      <GridFloor />

      {/* Programs */}
      {programArray.map((program) => (
        <ProgramNode key={program.id} program={program} />
      ))}

      {/* Camera Controls */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={20}
        maxDistance={150}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  );
}

// Main Component
export function GridVisualization() {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [50, 50, 50], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.setClearColor('#050812');
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
