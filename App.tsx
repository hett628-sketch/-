import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { Scene } from './components/Scene';
import { Overlay } from './components/Overlay';
import { TreeState } from './types';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.SCATTERED);

  const toggleState = () => {
    setTreeState((prev) => 
      prev === TreeState.SCATTERED ? TreeState.TREE_SHAPE : TreeState.SCATTERED
    );
  };

  return (
    <main className="relative w-full h-screen bg-[#05070a]">
      {/* 3D Canvas */}
      <Canvas
        dpr={[1, 2]} // Support high pixel density for crispy lines
        gl={{ 
          antialias: false, // Postprocessing handles AA or we accept aliasing for performance with bloom
          powerPreference: "high-performance",
          alpha: false,
          stencil: false,
          depth: true
        }}
      >
        <Suspense fallback={null}>
          <Scene treeState={treeState} />
        </Suspense>
      </Canvas>

      {/* Loading Indicator */}
      <Loader 
        containerStyles={{ background: '#05070a' }} 
        innerStyles={{ background: '#2c4aff', width: 200, height: 2 }}
        barStyles={{ background: '#ff007f', height: 2 }}
        dataInterpolation={(p) => `Loading Experience ${p.toFixed(0)}%`} 
      />

      {/* UI Overlay */}
      <Overlay treeState={treeState} toggleState={toggleState} />
    </main>
  );
};

export default App;