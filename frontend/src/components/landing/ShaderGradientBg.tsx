import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.14;
    vec2 drift = uv * 2.1 + vec2(t * 0.35, -t * 0.25) + (uMouse - 0.5) * 0.25;

    float n1 = snoise(drift);
    float n2 = snoise(drift * 1.8 - vec2(t * 0.4, t * 0.3));
    float flow = smoothstep(-0.6, 0.85, n1 * 0.65 + n2 * 0.35);

    vec3 navy = vec3(0.024, 0.043, 0.094);
    vec3 cyan = vec3(0.06, 0.46, 0.62);
    vec3 violet = vec3(0.32, 0.17, 0.65);

    vec3 color = mix(navy, violet * 0.55, flow * 0.65);
    float glow = smoothstep(0.3, 0.95, n2 * 0.5 + 0.5);
    color = mix(color, cyan * 0.45, glow * 0.55);

    // Soft vignette toward edges
    float dist = length(uv - vec2(0.5, 0.45));
    color *= smoothstep(1.15, 0.25, dist);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const NoisePlane: React.FC<{ mouseRef: React.MutableRefObject<{ x: number; y: number }> }> = ({
  mouseRef,
}) => {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    []
  );

  useFrame((state) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    materialRef.current.uniforms.uMouse.value.lerp(
      new THREE.Vector2(mouseRef.current.x, 1 - mouseRef.current.y),
      0.06
    );
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
};

interface ShaderGradientBgProps {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}

const ShaderGradientBg: React.FC<ShaderGradientBgProps> = ({ mouseRef }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#060b18]"
    >
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 1] }}
      >
        <NoisePlane mouseRef={mouseRef} />
      </Canvas>
    </div>
  );
};

export default ShaderGradientBg;
