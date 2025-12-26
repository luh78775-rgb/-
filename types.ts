
export enum AppState {
  FOLDED = 'FOLDED',
  SCATTERED = 'SCATTERED',
  ZOOMED = 'ZOOMED'
}

export interface HandData {
  isOpen: boolean;
  isFist: boolean;
  isPinching: boolean;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  pinchPosition: { x: number; y: number };
}

export interface PhotoItem {
  id: string;
  url: string;
  texture: any;
}
