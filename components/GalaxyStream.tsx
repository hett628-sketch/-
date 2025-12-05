import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, THEME_COLORS } from '../types';

const GalaxyStreamMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uColor: { value: new THREE.Color(THEME_COLORS.palePink) },
  },
  vertexShader: `
    uniform float uTime;
    uniform float uMorph;
    uniform vec3 uColor;

    attribute vec3 aTreePos;
    attribute vec3 aScatterPos;
    attribute float aCurvePos;
    attribute float aRandom;
    attribute float aSize;

    varying float vAlpha;
    varying vec3 vColor;

    float easeInOutCubic(float x) {
      return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    void main() {
      float t = easeInOutCubic(uMorph);
      float localMorph = clamp(t * 1.5 - aRandom * 0.5, 0.0, 1.0);
      vec3 pos = mix(aScatterPos, aTreePos, localMorph);

      // Flowing movement along the ribbon using noise/sine
      float flowPhase = uTime * 2.0 - aCurvePos * 10.0;
      
      // Gentle spiral pulse
      pos.x += sin(flowPhase) * 0.05 * uMorph;
      pos.z += cos(flowPhase) * 0.05 * uMorph;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Increased size slightly to make star shape visible
      gl_PointSize = aSize * (450.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;

      float tailFade = 1.0 - smoothstep(0.7, 1.0, aCurvePos);
      float flowPulse = 0.6 + 0.4 * sin(flowPhase);
      
      vAlpha = flowPulse * tailFade * 0.9; 
      vColor = uColor * 1.5; 
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec3 vColor;

    // Signed Distance Field for a 5-pointed star
    // p: coordinate
    // r: radius
    // rf: inner radius factor
    float sdStar5(in vec2 p, in float r, in float rf) {
        const vec2 k1 = vec2(0.809016994375, -0.587785252292);
        const vec2 k2 = vec2(-k1.x, k1.y);
        p.x = abs(p.x);
        p -= 2.0*max(dot(k1,p),0.0)*k1;
        p -= 2.0*max(dot(k2,p),0.0)*k2;
        p.x = abs(p.x);
        p.y -= r;
        vec2 ba = rf*vec2(-k1.y,k1.x) - vec2(0,1);
        float h = clamp( dot(p,ba)/dot(ba,ba), 0.0, r );
        return length(p-ba*h) * sign(p.y*ba.x-p.x*ba.y);
    }

    void main() {
      // Map UV from 0..1 to -1..1 centered
      vec2 p = (gl_PointCoord - 0.5) * 2.0;
      
      // Rotate 180 to point up (since UV y is inverted in some contexts, or just style)
      // Standard sdStar points up with p.y
      
      // SDF Star
      // r ~ 0.8 to fit in 1.0 box with padding
      // inner radius ~ 0.4
      float d = sdStar5(vec2(p.x, -p.y), 0.85, 0.45);

      // Render: Inside is negative distance
      if (d > 0.0) discard;

      // Add soft edge glow inside the star
      float glow = 1.0 - smoothstep(-0.3, 0.0, d);
      
      gl_FragColor = vec4(vColor, vAlpha * glow);
    }
  `
};

interface GalaxyStreamProps {
  count: number;
  treeState: TreeState;
}

export const GalaxyStream: React.FC<GalaxyStreamProps> = ({ count, treeState }) => {
  const meshRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, treePositions, scatterPositions, curvePos, randoms, sizes } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const treePositions = new Float32Array(count * 3);
    const scatterPositions = new Float32Array(count * 3);
    const curvePos = new Float32Array(count);
    const randoms = new Float32Array(count);
    const sizes = new Float32Array(count);

    const spiralHeight = 13.0;
    const spiralTurns = 3.5;
    const startRadius = 5.5;
    const endRadius = 0.5;
    const ribbonWidth = 0.7;

    for (let i = 0; i < count; i++) {
      const r = Math.random();
      randoms[i] = r;
      sizes[i] = 0.8 + Math.random() * 2.5; // Slightly larger for stars

      // --- Tree Position (Spiral Ribbon) ---
      const t = Math.random();
      curvePos[i] = t;

      const y = (t * spiralHeight) - (spiralHeight / 2) - 0.5;
      const currentRadiusBase = startRadius + (endRadius - startRadius) * t;
      const angle = t * spiralTurns * Math.PI * 2;

      const ox = (Math.random() - 0.5) * ribbonWidth;
      const oy = (Math.random() - 0.5) * ribbonWidth;
      const oz = (Math.random() - 0.5) * ribbonWidth;

      const tx = Math.cos(angle) * currentRadiusBase + ox;
      const ty = y + oy;
      const tz = Math.sin(angle) * currentRadiusBase + oz;

      treePositions[i * 3] = tx;
      treePositions[i * 3 + 1] = ty;
      treePositions[i * 3 + 2] = tz;

      // --- Scatter Position ---
      const sr = 20 + Math.random() * 15;
      const stheta = Math.random() * Math.PI * 2;
      const sphi = Math.acos(2 * Math.random() - 1);
      
      const sx = sr * Math.sin(sphi) * Math.cos(stheta);
      const sy = sr * Math.sin(sphi) * Math.sin(stheta);
      const sz = sr * Math.cos(sphi);

      scatterPositions[i * 3] = sx;
      scatterPositions[i * 3 + 1] = sy;
      scatterPositions[i * 3 + 2] = sz;

      positions[i * 3] = sx;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;
    }

    return { positions, treePositions, scatterPositions, curvePos, randoms, sizes };
  }, [count]);

  useFrame((state, delta) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      shaderRef.current.uniforms.uColor.value.set(THEME_COLORS.palePink);
      const targetMorph = treeState === TreeState.TREE_SHAPE ? 1.0 : 0.0;
      const currentMorph = shaderRef.current.uniforms.uMorph.value;
      shaderRef.current.uniforms.uMorph.value = THREE.MathUtils.lerp(currentMorph, targetMorph, delta * 1.5);
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aTreePos" count={treePositions.length / 3} array={treePositions} itemSize={3} />
        <bufferAttribute attach="attributes-aScatterPos" count={scatterPositions.length / 3} array={scatterPositions} itemSize={3} />
        <bufferAttribute attach="attributes-aCurvePos" count={curvePos.length} array={curvePos} itemSize={1} />
        <bufferAttribute attach="attributes-aRandom" count={randoms.length} array={randoms} itemSize={1} />
        <bufferAttribute attach="attributes-aSize" count={sizes.length} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        attach="material"
        args={[GalaxyStreamMaterial]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};