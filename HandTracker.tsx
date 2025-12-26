
import React, { useEffect, useRef } from 'react';
import { HandData } from '../types';

interface Props {
  onUpdate: (data: HandData | null) => void;
}

const HandTracker: React.FC<Props> = ({ onUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let hands: any = null;
    let camera: any = null;

    const loadMediaPipe = async () => {
      // Load from CDN
      const mpHands = (window as any).Hands;
      const mpCamera = (window as any).Camera;

      if (!mpHands) {
        // Dynamic script loading for MediaPipe if not present
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js';
        script.async = true;
        document.body.appendChild(script);
        
        const cameraScript = document.createElement('script');
        cameraScript.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js';
        cameraScript.async = true;
        document.body.appendChild(cameraScript);

        await new Promise((resolve) => {
          script.onload = () => {
            const check = setInterval(() => {
              if ((window as any).Hands && (window as any).Camera) {
                clearInterval(check);
                resolve(true);
              }
            }, 100);
          };
        });
      }

      const HandsClass = (window as any).Hands;
      const CameraClass = (window as any).Camera;

      hands = new HandsClass({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      hands.onResults(onResults);

      if (videoRef.current) {
        camera = new CameraClass(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current) {
              await hands.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480
        });
        camera.start();
      }
    };

    function onResults(results: any) {
      if (!canvasRef.current || !results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        onUpdate(null);
        return;
      }

      const landmarks = results.multiHandLandmarks[0];
      
      // Basic gesture detection
      // 1. Distance from palm (0) to tips (4, 8, 12, 16, 20)
      const wrist = landmarks[0];
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const middleTip = landmarks[12];
      const ringTip = landmarks[16];
      const pinkyTip = landmarks[20];

      const getDist = (p1: any, p2: any) => Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
      
      const thumbDist = getDist(wrist, thumbTip);
      const indexDist = getDist(wrist, indexTip);
      const middleDist = getDist(wrist, middleTip);
      const ringDist = getDist(wrist, ringTip);
      const pinkyDist = getDist(wrist, pinkyTip);

      const isOpen = indexDist > 0.3 && middleDist > 0.3 && ringDist > 0.3;
      const isFist = indexDist < 0.15 && middleDist < 0.15 && ringDist < 0.15;
      const isPinching = getDist(thumbTip, indexTip) < 0.05;

      const handCenter = {
        x: (wrist.x + indexTip.x + pinkyTip.x) / 3,
        y: (wrist.y + indexTip.y + pinkyTip.y) / 3,
        z: wrist.z
      };

      onUpdate({
        isOpen,
        isFist,
        isPinching,
        position: handCenter,
        rotation: { x: (handCenter.y - 0.5) * 2, y: (handCenter.x - 0.5) * 2, z: 0 },
        pinchPosition: { x: indexTip.x, y: indexTip.y }
      });

      // Draw debug
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.fillStyle = 'white';
        landmarks.forEach((pt: any) => {
          ctx.beginPath();
          ctx.arc(pt.x * canvasRef.current!.width, pt.y * canvasRef.current!.height, 2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    loadMediaPipe();

    return () => {
      if (camera) camera.stop();
      if (hands) hands.close();
    };
  }, [onUpdate]);

  return (
    <div className="relative w-full h-full">
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-0" playsInline />
      <canvas id="hand-canvas" ref={canvasRef} className="absolute inset-0 w-full h-full object-cover" width={640} height={480} />
      <div className="absolute inset-0 border-2 border-yellow-500/20 pointer-events-none" />
    </div>
  );
};

export default HandTracker;
