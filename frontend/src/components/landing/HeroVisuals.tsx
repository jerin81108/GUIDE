import React, { Component, ErrorInfo, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import Spline from '@splinetool/react-spline';
import * as THREE from 'three';

const SPLINE_PLACEHOLDER_URL =
  'https://prod.spline.design/glide-head-tracker-placeholder/scene.splinecode';

class SplineErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo): void {
    // Gracefully degrade to Three.js scene when placeholder URL is unreachable
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Procedural 3D Particle Face Mesh that smoothly rotates to follow the mouse pointer.
 */
const ParticleFaceMesh: React.FC<{
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}> = ({ mouseRef }) => {
  const groupRef = useRef<THREE.Group>(null);

  const { positions, colors } = useMemo(() => {
    const pts: number[] = [];
    const cols: number[] = [];
    const cyan = new THREE.Color('#22d3ee');
    const violet = new THREE.Color('#a78bfa');

    const pushPoint = (x: number, y: number, z: number, color: THREE.Color) => {
      pts.push(x, y, z);
      cols.push(color.r, color.g, color.b);
    };

    // Oval cranial & jaw contour
    for (let i = 0; i < 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      const rx = 1.05 * Math.cos(a);
      const ry = 1.38 * Math.sin(a);
      const z = -0.35 + 0.32 * Math.cos(a * 0.5);
      pushPoint(rx, ry, z, a > Math.PI ? violet : cyan);
    }

    // Facial surface lattice (cheeks & forehead)
    for (let gx = -5; gx <= 5; gx++) {
      for (let gy = -6; gy <= 6; gy++) {
        const nx = gx / 5.5;
        const ny = gy / 6.5;
        if (nx * nx + ny * ny <= 0.92) {
          const z = 0.42 * (1 - (nx * nx * 0.7 + ny * ny * 0.6));
          pushPoint(nx * 0.98, ny * 1.28, z, ny > 0 ? cyan : violet);
        }
      }
    }

    // Left & right eye rings + pupils
    for (const ex of [-0.38, 0.38]) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pushPoint(ex + 0.19 * Math.cos(a), 0.24 + 0.1 * Math.sin(a), 0.46, cyan);
      }
      pushPoint(ex, 0.24, 0.5, new THREE.Color('#ffffff'));
    }

    // Eyebrows
    for (const side of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const x = side * (0.18 + t * 0.38);
        const y = 0.48 + Math.sin(t * Math.PI) * 0.08;
        pushPoint(x, y, 0.44, violet);
      }
    }

    // Nose bridge
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      pushPoint(0, 0.22 - t * 0.45, 0.46 + t * 0.16, cyan);
    }

    // Mouth arc
    for (let i = 0; i < 28; i++) {
      const t = i / 27;
      const x = -0.32 + t * 0.64;
      const y = -0.52 - Math.sin(t * Math.PI) * 0.09;
      pushPoint(x, y, 0.42, violet);
    }

    return {
      positions: new Float32Array(pts),
      colors: new Float32Array(cols),
    };
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const targetY = (mouseRef.current.x - 0.5) * 0.65;
    const targetX = (mouseRef.current.y - 0.5) * 0.45;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetY + Math.sin(state.clock.elapsedTime * 0.5) * 0.08,
      0.08
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetX,
      0.08
    );
  });

  return (
    <group ref={groupRef}>
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={colors.length / 3}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
        />
      </points>
      {/* Subtle orbital tracking ring */}
      <mesh rotation={[Math.PI / 2.3, 0.2, 0]}>
        <torusGeometry args={[1.65, 0.015, 12, 96]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 3, 0.4, 0]}>
        <torusGeometry args={[1.85, 0.012, 12, 96]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.28} />
      </mesh>
    </group>
  );
};

interface HeroVisualsProps {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  enableSpline?: boolean;
}

const HeroVisuals: React.FC<HeroVisualsProps> = ({ mouseRef, enableSpline = true }) => {
  const [splineLoaded, setSplineLoaded] = useState(false);
  const [splineTimedOut, setSplineTimedOut] = useState(false);

  useEffect(() => {
    if (!enableSpline) return;
    const timer = window.setTimeout(() => {
      if (!splineLoaded) setSplineTimedOut(true);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [enableSpline, splineLoaded]);

  const threeFallback = (
    <div className="h-full w-full">
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 4.3], fov: 42 }}>
        <ambientLight intensity={0.7} />
        <ParticleFaceMesh mouseRef={mouseRef} />
      </Canvas>
    </div>
  );

  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-3xl border border-cyan-500/25 bg-slate-950/50 shadow-[0_0_60px_rgba(34,211,238,0.14)] backdrop-blur-xl sm:h-[440px]">
      {/* Spline scene (placeholder URL) with seamless Three.js particle face mesh fallback */}
      {enableSpline && !splineTimedOut ? (
        <SplineErrorBoundary fallback={threeFallback}>
          <div className="relative h-full w-full">
            {!splineLoaded && <div className="absolute inset-0">{threeFallback}</div>}
            <div
              className={`h-full w-full transition-opacity duration-500 ${
                splineLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <Spline
                scene={SPLINE_PLACEHOLDER_URL}
                onLoad={() => setSplineLoaded(true)}
                onError={() => setSplineTimedOut(true)}
              />
            </div>
          </div>
        </SplineErrorBoundary>
      ) : (
        threeFallback
      )}

      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/75 px-3.5 py-2 text-[11px] font-medium text-slate-300 backdrop-blur">
        <span className="text-cyan-300">Particle Face Mesh · Pointer Reactive</span>
        <span className="font-mono text-slate-400">478 Landmarks · On-Device</span>
      </div>
    </div>
  );
};

export default HeroVisuals;
