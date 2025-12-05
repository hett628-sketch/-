import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, THEME_COLORS } from '../types';

interface OrnamentsProps {
  count: number;
  treeState: TreeState;
  type: 'sphere' | 'star';
  color: string;
  scaleBase: number;
}

export const Ornaments: React.FC<OrnamentsProps> = ({ count, treeState, type, color, scaleBase }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Data storage
  const data = useMemo(() => {
    const temp = [];
    const treeHeight = 11;
    const treeRadius = 4.0;

    for (let i = 0; i < count; i++) {
      // Tree Position (Surface of cone)
      const yNorm = Math.random();
      const y = (yNorm * treeHeight) - (treeHeight / 2);
      // Mostly on the surface for ornaments
      const radiusAtY = (1.0 - yNorm) * treeRadius;
      
      // Slightly randomize radius so some are deep inside, some outside
      const r = radiusAtY * (0.8 + Math.random() * 0.4); 
      const angle = Math.random() * Math.PI * 2;

      const tx = Math.cos(angle) * r;
      const ty = y;
      const tz = Math.sin(angle) * r;

      // Scatter Position
      const sr = 12 + Math.random() * 15;
      const stheta = Math.random() * Math.PI * 2;
      const sphi = Math.acos(2 * Math.random() - 1);
      
      const sx = sr * Math.sin(sphi) * Math.cos(stheta);
      const sy = sr * Math.sin(sphi) * Math.sin(stheta);
      const sz = sr * Math.cos(sphi);

      temp.push({
        treePos: new THREE.Vector3(tx, ty, tz),
        scatterPos: new THREE.Vector3(sx, sy, sz),
        currentPos: new THREE.Vector3(sx, sy, sz), // Start at scatter
        speed: 0.5 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        scale: (scaleBase * 0.5) + Math.random() * scaleBase
      });
    }
    return temp;
  }, [count, scaleBase]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const isTree = treeState === TreeState.TREE_SHAPE;
    const time = state.clock.elapsedTime;
    
    // Dampening factor for smooth movement
    // We update each instance manually for maximum control over "physics" feel
    
    data.forEach((d, i) => {
      const target = isTree ? d.treePos : d.scatterPos;
      
      // Interpolate current position to target
      // Using a custom lerp factor that's frame-rate independent-ish
      const lerpSpeed = d.speed * delta * (isTree ? 2.0 : 1.0); // Gather faster than scatter
      d.currentPos.lerp(target, lerpSpeed);

      // Add floating noise
      const floatAmp = isTree ? 0.05 : 0.2; // Float more when scattered
      const floatFreq = isTree ? 1.0 : 0.5;
      
      const xNoise = Math.sin(time * floatFreq + d.phase) * floatAmp;
      const yNoise = Math.cos(time * floatFreq * 0.8 + d.phase) * floatAmp;
      const zNoise = Math.sin(time * floatFreq * 1.2 + d.phase) * floatAmp;

      dummy.position.set(
        d.currentPos.x + xNoise,
        d.currentPos.y + yNoise,
        d.currentPos.z + zNoise
      );

      // Rotation
      dummy.rotation.set(
        xNoise + time * 0.2,
        yNoise + time * 0.2,
        zNoise
      );

      // Scale (pop in effect logic could go here, but static for now)
      dummy.scale.setScalar(d.scale);

      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  // Material setup
  const geometry = useMemo(() => {
    return type === 'sphere' 
      ? new THREE.SphereGeometry(1, 16, 16) 
      : new THREE.IcosahedronGeometry(1, 0); // Low poly star/crystal look
  }, [type]);

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshPhysicalMaterial 
        color={color} 
        emissive={color}
        emissiveIntensity={2} // High emissive for Bloom
        roughness={0.2}
        metalness={0.9}
        toneMapped={false} // Important for bright bloom colors
      />
    </instancedMesh>
  );
};