import React from 'react';
import { TreeState } from '../types';

interface OverlayProps {
  treeState: TreeState;
  toggleState: () => void;
}

export const Overlay: React.FC<OverlayProps> = ({ treeState, toggleState }) => {
  const isTree = treeState === TreeState.TREE_SHAPE;

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-8 md:p-16">
      {/* Header */}
      <header className="flex flex-col items-start space-y-2">
        <h1 className="text-2xl md:text-5xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-200 via-white to-pink-300 font-serif drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] leading-tight">
          ☆.🎄.:*🛷°☆.🦌.:*🧣
        </h1>
      </header>

      {/* Top Right - Empty as requested */}
      <div className="absolute top-8 right-8 md:top-16 md:right-16 flex space-x-4">
      </div>

      {/* Footer / Controls */}
      <div className="flex flex-row justify-between items-end w-full">
        <div className="flex flex-col space-y-1">
          <p className="text-blue-200/80 text-xs tracking-[0.2em] font-light">
            Merry Christmas--TIANTIAN
          </p>
        </div>

        <button
          onClick={toggleState}
          className="pointer-events-auto group relative px-6 py-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-full overflow-hidden transition-all duration-500 hover:bg-white/10 hover:border-pink-300/50 hover:shadow-[0_0_30px_rgba(255,105,180,0.3)] flex items-center justify-center"
        >
          <span className="relative z-10 text-3xl transition-transform duration-500 group-hover:scale-125 group-hover:rotate-12 block filter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
             🪄
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-pink-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        </button>
      </div>
    </div>
  );
};