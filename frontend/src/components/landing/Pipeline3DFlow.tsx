import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const STAGE_X = [-3.6, -2.15, -0.7, 0.7, 2.15, 3.6];
const STAGE_COLORS = ['#22d3ee', '#38bdf8', '#818cf8', '#a78bfa', '#c084fc', '#34d399'];

const PipelineNodesAndPulses: React.FC = () => {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const nodeRefs = useRef<Array<THREE.Mesh | null>>([]);

  const spineLine = useMemo(() => {
    const points = STAGE_X.map((x, idx) => new THREE.Vector3(x, Math.sin(idx * 0.9) * 0.28, 0));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.45,
    });
    return new THREE.Line(geometry, material);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    nodeRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = t * 0.7 + idx * 0.4;
      mesh.rotation.x = Math.sin(t * 0.6 + idx) * 0.25;
      const scale = 1 + Math.sin(t * 2.5 - idx * 0.8) * 0.08;
      mesh.scale.setScalar(scale);
    });

    pulseRefs.current.forEach((pulse, pIdx) => {
      if (!pulse) return;
      const progress = ((t * 0.45 + pIdx * 0.33) % 1);
      const x = THREE.MathUtils.lerp(STAGE_X[0], STAGE_X[STAGE_X.length - 1], progress);
      const segPos = progress * (STAGE_X.length - 1);
      const y = Math.sin(segPos * 0.9) * 0.28;
      pulse.position.set(x, y, 0.15);
    });
  });

  return (
    <group>
      {/* Connecting spine */}
      <primitive object={spineLine} />

      {/* 6 Pipeline stage octahedrons */}
      {STAGE_X.map((x, idx) => (
        <mesh
          key={x}
          ref={(el) => {
            nodeRefs.current[idx] = el;
          }}
          position={[x, Math.sin(idx * 0.9) * 0.28, 0]}
        >
          <octahedronGeometry args={[0.36, 0]} />
          <meshStandardMaterial
            color={STAGE_COLORS[idx]}
            emissive={STAGE_COLORS[idx]}
            emissiveIntensity={0.45}
            metalness={0.3}
            roughness={0.2}
            wireframe={idx % 2 === 1}
          />
        </mesh>
      ))}

      {/* Flowing data spheres */}
      {[0, 1, 2].map((pIdx) => (
        <mesh
          key={pIdx}
          ref={(el) => {
            pulseRefs.current[pIdx] = el;
          }}
        >
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  );
};

interface Pipeline3DFlowProps {
  stages: string[];
}

const Pipeline3DFlow: React.FC<Pipeline3DFlowProps> = ({ stages }) => {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/70 p-4 backdrop-blur-xl">
      <div className="h-[220px] w-full">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.2], fov: 40 }}>
          <ambientLight intensity={0.8} />
          <pointLight position={[0, 3, 4]} intensity={2} color="#22d3ee" />
          <PipelineNodesAndPulses />
        </Canvas>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {stages.map((label, idx) => (
          <div
            key={label}
            className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-center text-xs font-bold text-slate-200"
          >
            <span className="mr-1.5 font-mono text-cyan-400">0{idx + 1}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Pipeline3DFlow;
