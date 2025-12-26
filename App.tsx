
import React, { useState, useEffect, useRef, useCallback } from 'react';
import SceneManager from './components/SceneManager';
import HandTracker from './components/HandTracker';
import { AppState, HandData, PhotoItem } from './types';
import { Camera, Upload, MousePointer2, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.FOLDED);
  const [handData, setHandData] = useState<HandData | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initial load
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const newPhotos: PhotoItem[] = [];
    // Fix: Explicitly type 'file' as 'File' to resolve TypeScript error on line 27 where it was being inferred as 'unknown'
    Array.from(files).forEach((file: File) => {
      const url = URL.createObjectURL(file);
      newPhotos.push({
        id: Math.random().toString(36).substr(2, 9),
        url,
        texture: null // Handled in SceneManager
      });
    });
    setPhotos(prev => [...prev, ...newPhotos]);
  };

  const onHandUpdate = useCallback((data: HandData | null) => {
    setHandData(data);
    
    if (data) {
      if (data.isFist && appState !== AppState.FOLDED) {
        setAppState(AppState.FOLDED);
      } else if (data.isOpen && appState === AppState.FOLDED) {
        setAppState(AppState.SCATTERED);
      } else if (data.isPinching && appState === AppState.SCATTERED) {
        setAppState(AppState.ZOOMED);
      } else if (!data.isPinching && appState === AppState.ZOOMED) {
        setAppState(AppState.SCATTERED);
      }
    }
  }, [appState]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Three.js Scene */}
      <SceneManager 
        appState={appState} 
        handData={handData} 
        photos={photos} 
      />

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
        
        {/* Top Header */}
        <div className="flex justify-between items-start pointer-events-auto">
          <div className="text-white">
            <h1 className="text-4xl font-cinzel font-bold tracking-widest text-yellow-500 drop-shadow-[0_2px_10px_rgba(234,179,8,0.5)]">
              NOËL ÉTHÉRÉ
            </h1>
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400 mt-1">Cinematic Particle Photo Tree</p>
          </div>
          
          <div className="flex gap-4">
             <button 
              onClick={() => setIsCameraActive(!isCameraActive)}
              className={`p-3 rounded-full border transition-all duration-500 ${isCameraActive ? 'bg-red-600 border-red-400' : 'bg-white/10 border-white/20 hover:bg-white/20'}`}
            >
              <Camera className="w-6 h-6 text-white" />
            </button>
            <label className="p-3 rounded-full bg-yellow-600 border border-yellow-400 hover:bg-yellow-500 transition-all cursor-pointer">
              <Upload className="w-6 h-6 text-white" />
              <input type="file" multiple accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Hand Feedback */}
        <div className="absolute bottom-8 left-8 flex flex-col gap-4 pointer-events-auto">
           <div className="bg-black/60 backdrop-blur-md border border-white/10 p-4 rounded-xl text-white w-64 shadow-2xl">
              <h3 className="text-sm font-bold text-yellow-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Gesture Controls
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Fold Tree</span>
                  <span className={`px-2 py-1 rounded ${handData?.isFist ? 'bg-yellow-600 text-white' : 'bg-white/10 text-gray-500'}`}>Fist ✊</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Scatter Elements</span>
                  <span className={`px-2 py-1 rounded ${handData?.isOpen ? 'bg-yellow-600 text-white' : 'bg-white/10 text-gray-500'}`}>Open Palm 🖐️</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Zoom Photo</span>
                  <span className={`px-2 py-1 rounded ${handData?.isPinching ? 'bg-yellow-600 text-white' : 'bg-white/10 text-gray-500'}`}>Pinch 🤏</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Rotate Camera</span>
                  <span className="bg-white/10 text-gray-500 px-2 py-1 rounded">Move Hand ✋</span>
                </div>
              </div>
           </div>
        </div>

        {/* Bottom Status */}
        <div className="flex justify-end items-end">
          <div className="bg-black/40 px-6 py-2 rounded-full border border-white/5 text-[10px] text-gray-500 uppercase tracking-[0.2em]">
            Status: <span className="text-yellow-500">{appState}</span> | Photos: <span className="text-white">{photos.length}</span>
          </div>
        </div>
      </div>

      {/* Hand Tracking Hidden Video/Canvas */}
      {isCameraActive && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-48 h-36 bg-black rounded-lg border border-yellow-500/30 overflow-hidden shadow-2xl z-50">
           <HandTracker onUpdate={onHandUpdate} />
        </div>
      )}

      {/* Loading Screen */}
      {loading && (
        <div className="absolute inset-0 bg-black flex items-center justify-center z-[100] transition-opacity duration-1000">
           <div className="text-center">
              <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
              <p className="text-yellow-500 font-cinzel tracking-widest animate-pulse">PREPARING MAGIC...</p>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
