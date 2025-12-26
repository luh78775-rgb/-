
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import { AppState, HandData, PhotoItem } from '../types';
import gsap from 'gsap';

interface Props {
  appState: AppState;
  handData: HandData | null;
  photos: PhotoItem[];
}

const SceneManager: React.FC<Props> = ({ appState, handData, photos }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer;
    instances: {
      cubes: THREE.InstancedMesh;
      spheres: THREE.InstancedMesh;
      cones: THREE.InstancedMesh;
    };
    photoMeshes: THREE.Mesh[];
    targetPositions: THREE.Vector3[];
    targetRotations: THREE.Euler[];
    particles: THREE.Points;
  } | null>(null);

  const COUNT = 120; // Number of tree elements

  useEffect(() => {
    if (!containerRef.current) return;

    // --- SETUP ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.FogExp2(0x050505, 0.05);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 12);
    camera.lookAt(0, 3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.2;
    containerRef.current.appendChild(renderer.domElement);

    // --- LIGHTS ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(0xffd700, 150, 50, 0.5, 1);
    spotLight.position.set(5, 15, 5);
    spotLight.castShadow = true;
    scene.add(spotLight);

    const topLight = new THREE.PointLight(0xff0000, 50);
    topLight.position.set(0, 10, 0);
    scene.add(topLight);

    // --- MATERIALS ---
    const matGold = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1, roughness: 0.1 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xaa0000, metalness: 0.4, roughness: 0.6 });
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x1a3c1a, metalness: 0.3, roughness: 0.8 });

    // --- INSTANCED MESHES ---
    const cubeGeom = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const sphereGeom = new THREE.SphereGeometry(0.2, 16, 16);
    const coneGeom = new THREE.ConeGeometry(0.15, 0.4, 16);

    const cubes = new THREE.InstancedMesh(cubeGeom, matGold, COUNT);
    const spheres = new THREE.InstancedMesh(sphereGeom, matRed, COUNT);
    const cones = new THREE.InstancedMesh(coneGeom, matGreen, COUNT);
    
    scene.add(cubes, spheres, cones);

    // Generate Initial Formation (Tree)
    const generateTreePositions = () => {
      const pos: THREE.Vector3[] = [];
      const rot: THREE.Euler[] = [];
      
      for (let i = 0; i < COUNT * 3; i++) {
        const h = Math.random() * 8;
        const radius = (8 - h) * 0.4;
        const angle = Math.random() * Math.PI * 2;
        
        pos.push(new THREE.Vector3(
          Math.cos(angle) * radius,
          h,
          Math.sin(angle) * radius
        ));
        rot.push(new THREE.Euler(Math.random(), Math.random(), Math.random()));
      }
      return { pos, rot };
    };

    const treeFormation = generateTreePositions();

    // Set Initial Matrix
    const dummy = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      // Cubes
      dummy.position.copy(treeFormation.pos[i]);
      dummy.rotation.copy(treeFormation.rot[i]);
      dummy.updateMatrix();
      cubes.setMatrixAt(i, dummy.matrix);
      // Spheres
      dummy.position.copy(treeFormation.pos[i + COUNT]);
      dummy.rotation.copy(treeFormation.rot[i + COUNT]);
      dummy.updateMatrix();
      spheres.setMatrixAt(i, dummy.matrix);
      // Cones
      dummy.position.copy(treeFormation.pos[i + COUNT * 2]);
      dummy.rotation.copy(treeFormation.rot[i + COUNT * 2]);
      dummy.updateMatrix();
      cones.setMatrixAt(i, dummy.matrix);
    }

    // --- PHOTO CLOUD ---
    const photoMeshes: THREE.Mesh[] = [];

    // --- PARTICLES ---
    const partGeom = new THREE.BufferGeometry();
    const partCount = 1000;
    const partPos = new Float32Array(partCount * 3);
    for (let i = 0; i < partCount * 3; i++) partPos[i] = (Math.random() - 0.5) * 20;
    partGeom.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
    const partMat = new THREE.PointsMaterial({ color: 0xffd700, size: 0.03, transparent: true, opacity: 0.6 });
    const particles = new THREE.Points(partGeom, partMat);
    scene.add(particles);

    // --- POST PROCESSING ---
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
    bloomPass.threshold = 0.2;
    bloomPass.strength = 1.0;
    bloomPass.radius = 0.5;

    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);

    sceneRef.current = {
      scene, camera, renderer, composer,
      instances: { cubes, spheres, cones },
      photoMeshes,
      targetPositions: treeFormation.pos,
      targetRotations: treeFormation.rot,
      particles
    };

    const animate = () => {
      requestAnimationFrame(animate);
      if (sceneRef.current) {
        const { composer, particles } = sceneRef.current;
        particles.rotation.y += 0.001;
        composer.render();
      }
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update Photos
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, photoMeshes } = sceneRef.current;

    // Clear old photos
    photoMeshes.forEach(m => scene.remove(m));
    photoMeshes.length = 0;

    const loader = new THREE.TextureLoader();
    photos.forEach((photo, idx) => {
      const texture = loader.load(photo.url);
      const geom = new THREE.PlaneGeometry(0.8, 1);
      const mat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geom, mat);
      
      // Position based on state (initial tree)
      const h = Math.random() * 8;
      const radius = (8 - h) * 0.45;
      const angle = (idx / photos.length) * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * radius, h, Math.sin(angle) * radius);
      mesh.lookAt(0, h, 0);
      
      scene.add(mesh);
      photoMeshes.push(mesh);
    });
  }, [photos]);

  // Handle State Changes with GSAP
  useEffect(() => {
    if (!sceneRef.current) return;
    const { instances, photoMeshes, camera } = sceneRef.current;

    if (appState === AppState.SCATTERED) {
      // Scatter animation
      const animateInstances = (mesh: THREE.InstancedMesh) => {
        const dummy = new THREE.Object3D();
        for (let i = 0; i < mesh.count; i++) {
          const targetX = (Math.random() - 0.5) * 15;
          const targetY = (Math.random() - 0.5) * 15 + 4;
          const targetZ = (Math.random() - 0.5) * 15;
          
          gsap.to(dummy.position, {
            x: targetX, y: targetY, z: targetZ,
            duration: 1.5, ease: "power2.out",
            onUpdate: () => {
              dummy.updateMatrix();
              mesh.setMatrixAt(i, dummy.matrix);
              mesh.instanceMatrix.needsUpdate = true;
            }
          });
        }
      };

      animateInstances(instances.cubes);
      animateInstances(instances.spheres);
      animateInstances(instances.cones);

      photoMeshes.forEach((mesh) => {
        gsap.to(mesh.position, {
          x: (Math.random() - 0.5) * 12,
          y: (Math.random() - 0.5) * 12 + 4,
          z: (Math.random() - 0.5) * 12,
          duration: 1.5, ease: "power2.out"
        });
        gsap.to(mesh.rotation, {
          x: Math.random() * Math.PI,
          y: Math.random() * Math.PI,
          duration: 1.5
        });
      });

    } else if (appState === AppState.FOLDED) {
      // Return to Tree
      const { targetPositions, targetRotations } = sceneRef.current;
      const animateBack = (mesh: THREE.InstancedMesh, offset: number) => {
        const dummy = new THREE.Object3D();
        for (let i = 0; i < mesh.count; i++) {
          const targetPos = targetPositions[i + offset];
          const targetRot = targetRotations[i + offset];
          
          gsap.to(dummy.position, {
            x: targetPos.x, y: targetPos.y, z: targetPos.z,
            duration: 1.2, ease: "back.out(1.2)",
            onUpdate: () => {
              dummy.rotation.copy(targetRot);
              dummy.updateMatrix();
              mesh.setMatrixAt(i, dummy.matrix);
              mesh.instanceMatrix.needsUpdate = true;
            }
          });
        }
      };
      animateBack(instances.cubes, 0);
      animateBack(instances.spheres, COUNT);
      animateBack(instances.cones, COUNT * 2);

      photoMeshes.forEach((mesh, idx) => {
        const h = Math.random() * 8;
        const radius = (8 - h) * 0.45;
        const angle = (idx / photoMeshes.length) * Math.PI * 2;
        gsap.to(mesh.position, {
          x: Math.cos(angle) * radius,
          y: h,
          z: Math.sin(angle) * radius,
          duration: 1.2, ease: "power2.inOut"
        });
        gsap.to(mesh.rotation, { x: 0, y: -angle, z: 0, duration: 1.2 });
      });

      // Reset camera
      gsap.to(camera.position, { x: 0, y: 5, z: 12, duration: 1 });
    } else if (appState === AppState.ZOOMED) {
        // Find nearest photo or just zoom first
        if (photoMeshes.length > 0) {
            const mesh = photoMeshes[0];
            gsap.to(camera.position, {
                x: mesh.position.x * 1.2,
                y: mesh.position.y,
                z: mesh.position.z + 2,
                duration: 0.8,
                onUpdate: () => camera.lookAt(mesh.position)
            });
        }
    }
  }, [appState]);

  // Hand Rotation Effect
  useEffect(() => {
    if (!sceneRef.current || !handData || appState === AppState.ZOOMED) return;
    const { scene } = sceneRef.current;
    
    // Smooth camera orbit based on hand
    const targetRotY = handData.rotation.y * 0.5;
    const targetRotX = handData.rotation.x * 0.2;
    
    gsap.to(scene.rotation, {
        y: targetRotY,
        x: targetRotX,
        duration: 0.5,
        ease: "sine.out"
    });
  }, [handData, appState]);

  return <div ref={containerRef} className="w-full h-full" />;
};

export default SceneManager;
