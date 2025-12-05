import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera, Sparkles, Billboard } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { TreeState, THEME_COLORS } from '../types';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { GalaxyStream } from './GalaxyStream';
import * as THREE from 'three';

interface SceneProps {
  treeState: TreeState;
}

// Simple Glow Shader for the star halo
const StarGlowMaterial = {
  uniforms: {
    uColor: { value: new THREE.Color('white') }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      float d = distance(vUv, vec2(0.5));
      // Radial soft gradient
      float alpha = 1.0 - smoothstep(0.0, 0.5, d);
      alpha = pow(alpha, 2.5); // Soft falloff
      gl_FragColor = vec4(uColor, alpha * 0.8);
    }
  `
};

// Special component for the glowing top star (Pentagram)
const TopStar: React.FC<{ treeState: TreeState }> = ({ treeState }) => {
  const meshRef = useRef<THREE.Group>(null);
  
  // Define positions
  const treePos = new THREE.Vector3(0, 6.2, 0);
  const scatterPos = new THREE.Vector3(5, 12, -5); 

  // Create 5-pointed star shape
  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.7; // Size similar to ribbon diameter
    const innerRadius = 0.35;
    
    // Start from top point (rotate -PI/2)
    for (let i = 0; i < points * 2; i++) {
        const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeSettings = {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2
    };

    return new THREE.ExtrudeGeometry(shape, extrudeSettings);
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const isTree = treeState === TreeState.TREE_SHAPE;
    
    // Move
    const target = isTree ? treePos : scatterPos;
    // Wander a bit when scattered
    const time = state.clock.elapsedTime;
    const wander = isTree ? new THREE.Vector3(0,0,0) : new THREE.Vector3(Math.sin(time)*2, Math.cos(time)*1, 0);
    
    meshRef.current.position.lerp(target.clone().add(wander), delta * 1.5);
    
    // Rotate - slowly spin
    meshRef.current.rotation.y += delta * 0.5;
    // Slight tilt wobble
    meshRef.current.rotation.z = Math.sin(time) * 0.1;
  });

  return (
    <group ref={meshRef}>
      {/* The Solid Star */}
      <mesh geometry={starGeometry}>
        <meshBasicMaterial color="white" toneMapped={false} />
      </mesh>

      {/* The Glow Layer (Billboarded) */}
      <Billboard>
        <mesh>
            <planeGeometry args={[3.0, 3.0]} />
            <shaderMaterial 
                args={[StarGlowMaterial]} 
                transparent 
                depthWrite={false} 
                blending={THREE.AdditiveBlending}
            />
        </mesh>
      </Billboard>
      
      {/* Light Emitter */}
      <pointLight distance={15} intensity={4} color="white" decay={2} />
    </group>
  );
};

export const Scene: React.FC<SceneProps> = ({ treeState }) => {
  const controlsRef = useRef<any>(null);

  // Dynamic Camera Movement
  useFrame((state, delta) => {
    if (controlsRef.current) {
        controlsRef.current.autoRotate = true;
        controlsRef.current.autoRotateSpeed = treeState === TreeState.TREE_SHAPE ? 0.8 : 0.3;
        controlsRef.current.update();
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 2, 28]} fov={45} />
      <OrbitControls 
        ref={controlsRef} 
        enablePan={false} 
        maxPolarAngle={Math.PI / 1.6} 
        minPolarAngle={Math.PI / 3.5}
        maxDistance={45}
        minDistance={12}
      />

      {/* Lighting - Adjusted for Pale Blue Theme */}
      <ambientLight intensity={0.5} color={THEME_COLORS.paleBlue} />
      
      {/* Soft Pink Accent Light (Reduced intensity) */}
      <pointLight position={[15, 5, 5]} intensity={0.8} color={THEME_COLORS.softPink} distance={60} decay={2} />
      
      {/* Cool Blue Rim Light */}
      <pointLight position={[-15, 0, -10]} intensity={2.0} color={THEME_COLORS.accentBlue} distance={60} decay={2} />
      
      {/* Central glow core for the tree - REDUCED INTENSITY TO FIX BRIGHTNESS */}
      <pointLight position={[0, -2, 0]} intensity={treeState === TreeState.TREE_SHAPE ? 0.8 : 0.2} color={THEME_COLORS.paleBlue} distance={25} />

      {/* Main Tree Elements */}
      <group rotation={[0, 0, 0]}>
        {/* 1. The Needles / Foliage Particles - Pale Blue Dominant */}
        <Foliage count={7000} treeState={treeState} />

        {/* 2. Top Glowing Star (Pentagram) with Aura */}
        <TopStar treeState={treeState} />

        {/* 3. Galaxy Ribbon (Pale Pink Flowing Stream) */}
        <GalaxyStream count={1500} treeState={treeState} />

        {/* 4. Ornaments - Desaturated Small Pink Spheres (Smaller & Less Saturated) */}
        <Ornaments 
          count={120} 
          treeState={treeState} 
          type="sphere" 
          color="#e090b0" // Even less saturated pink
          scaleBase={0.06} // Smaller volume
        />

        {/* 5. Ornaments - Silver Crystals */}
        <Ornaments 
          count={180} 
          treeState={treeState} 
          type="star" 
          color={THEME_COLORS.silver} 
          scaleBase={0.12} 
        />
        
        {/* 6. Ornaments - Darker Blue Depth Fillers */}
        <Ornaments 
            count={80}
            treeState={treeState}
            type="sphere"
            color={THEME_COLORS.accentBlue}
            scaleBase={0.1}
        />
      </group>

      {/* Ambient Silver Sparkles - surrounding dust */}
      <Sparkles 
        count={500}
        scale={25}
        size={2}
        speed={0.4}
        opacity={0.6}
        color={THEME_COLORS.silver}
      />

      {/* Background Environment */}
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
      
      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
          luminanceThreshold={1.0} // Higher threshold so only bright whites/pinks glow
          mipmapBlur 
          intensity={0.8} // Reduced bloom intensity
          radius={0.7}
        />
        <Noise opacity={0.05} blendFunction={BlendFunction.OVERLAY} />
        <Vignette eskil={false} offset={0.1} darkness={1.0} />
      </EffectComposer>
    </>
  );
};