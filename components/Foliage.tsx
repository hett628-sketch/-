import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, THEME_COLORS } from '../types';

// Custom Shader Material for performant morphing particles
const FoliageMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uMorph: { value: 0 }, // 0 = Scattered, 1 = Tree
    uColorBase: { value: new THREE.Color('#ff9ec1') }, // Pink for Cubes
    uColorPink: { value: new THREE.Color(THEME_COLORS.softPink) }, // Soft Pink
    uColorWhite: { value: new THREE.Color(THEME_COLORS.silver) }, // Silver
  },
  vertexShader: `
    uniform float uTime;
    uniform float uMorph;
    uniform vec3 uColorBase;
    uniform vec3 uColorPink;
    uniform vec3 uColorWhite;

    attribute vec3 aTreePos;
    attribute vec3 aScatterPos;
    attribute float aRandom;
    attribute float aSize;
    
    varying float vAlpha;
    varying vec3 vColor;
    varying float vRandom;

    // Easing function for smoother transition
    float easeInOutCubic(float x) {
      return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    void main() {
      vRandom = aRandom;
      
      // Interpolate between scatter and tree positions
      float t = easeInOutCubic(uMorph);
      
      // Add a little delay based on randomness for organic feel
      float localMorph = clamp(t * 1.2 - aRandom * 0.2, 0.0, 1.0);
      
      vec3 pos = mix(aScatterPos, aTreePos, localMorph);
      
      // Add breathing/floating movement
      pos.y += sin(uTime * 2.0 + aRandom * 10.0) * 0.1;
      pos.x += cos(uTime * 1.5 + aRandom * 10.0) * 0.05;
      
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Size attenuation
      gl_PointSize = aSize * (350.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;

      // Varying alpha based on randomness and time
      // SIGNIFICANTLY REDUCED for Tree State to prevent blowout
      float baseAlpha = 0.25 + 0.3 * sin(uTime * 3.0 + aRandom * 20.0);
      
      // Dim particles slightly when they are aggregated to avoid whiteout
      float morphFactor = smoothstep(0.0, 1.0, uMorph);
      vAlpha = mix(baseAlpha, baseAlpha * 0.4, morphFactor); 
      
      // COLOR LOGIC:
      vec3 c = uColorBase;
      
      // White/Silver particles
      if (aRandom > 0.95) {
        c = mix(uColorBase, uColorWhite, (aRandom - 0.95) * 10.0);
        vAlpha *= 1.8; // Keep white sparkles brighter
      }

      // Pink highlights
      if (aRandom < 0.1) {
         c = uColorPink;
      }
      
      vColor = c;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec3 vColor;
    varying float vRandom;

    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float alpha = 0.0;
      
      // SHAPE LOGIC:
      
      // If vRandom > 0.95, it is a White/Silver particle -> DIAMOND SPARKLE
      if (vRandom > 0.95) {
         // Diamond shape for glitter (L1 norm)
         vec2 uvAbs = abs(uv);
         float d = uvAbs.x + uvAbs.y;
         if (d > 0.5) discard;
         alpha = smoothstep(0.5, 0.1, d); // sharp center
      } 
      else {
        // Main Body (Pink) -> CUBE (L-infinity norm)
        float d = max(abs(uv.x), abs(uv.y));
        if (d > 0.45) discard; 
        
        // Slight glow on edges of cube
        alpha = smoothstep(0.45, 0.35, d);
      }

      gl_FragColor = vec4(vColor, vAlpha * alpha);
    }
  `
};

interface FoliageProps {
  count: number;
  treeState: TreeState;
}

export const Foliage: React.FC<FoliageProps> = ({ count, treeState }) => {
  const meshRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  // Generate Geometry Data
  const { positions, treePositions, scatterPositions, randoms, sizes } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const treePositions = new Float32Array(count * 3);
    const scatterPositions = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const sizes = new Float32Array(count);

    const treeHeight = 13;
    const treeRadius = 5.0;

    for (let i = 0; i < count; i++) {
      // --- Tree Shape (Cone) ---
      // Distribute more points at the bottom
      const yNorm = Math.pow(Math.random(), 1.2); 
      const y = (yNorm * treeHeight) - (treeHeight / 2) - 1.0; // Lower center slightly
      const radiusAtY = (1.0 - yNorm) * treeRadius;
      
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radiusAtY; 
      
      const tx = Math.cos(angle) * r;
      const tz = Math.sin(angle) * r;
      const ty = y;

      treePositions[i * 3] = tx;
      treePositions[i * 3 + 1] = ty;
      treePositions[i * 3 + 2] = tz;

      // --- Scatter Shape (Sphere/Cloud) ---
      const sr = 18 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      
      const sx = sr * Math.sin(phi) * Math.cos(theta);
      const sy = sr * Math.sin(phi) * Math.sin(theta);
      const sz = sr * Math.cos(phi);

      scatterPositions[i * 3] = sx;
      scatterPositions[i * 3 + 1] = sy;
      scatterPositions[i * 3 + 2] = sz;

      // Initial positions
      positions[i * 3] = sx;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;

      const rnd = Math.random();
      randoms[i] = rnd;

      // Size Logic Updated:
      if (rnd > 0.95) {
        // Silver Sparkles - Keep them reasonably sized
        sizes[i] = 1.0 + Math.random() * 2.0; 
      } else {
        // Pink Cubes - Reduced size for finer texture
        sizes[i] = 0.2 + Math.random() * 0.5;
      }
    }

    return { positions, treePositions, scatterPositions, randoms, sizes };
  }, [count]);

  useFrame((state, delta) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      // Ensure color is updated if theme changes
      shaderRef.current.uniforms.uColorPink.value.set(THEME_COLORS.softPink);

      const targetMorph = treeState === TreeState.TREE_SHAPE ? 1.0 : 0.0;
      const currentMorph = shaderRef.current.uniforms.uMorph.value;
      
      const speed = 2.0;
      shaderRef.current.uniforms.uMorph.value = THREE.MathUtils.lerp(currentMorph, targetMorph, delta * speed);
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTreePos"
          count={treePositions.length / 3}
          array={treePositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aScatterPos"
          count={scatterPositions.length / 3}
          array={scatterPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={randoms.length}
          array={randoms}
          itemSize={1}
        />
         <bufferAttribute
          attach="attributes-aSize"
          count={sizes.length}
          array={sizes}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        attach="material"
        args={[FoliageMaterial]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};