export type GestureType =
  | 'idle'
  | 'cursor_move'
  | 'pinch_click'
  | 'pinch_drag'
  | 'open_palm'
  | 'two_finger_scroll'
  | 'closed_fist'
  | 'two_hand_zoom'
  | 'swipe_left'
  | 'swipe_right'
  | 'peace_sign';

export type HandednessLabel = 'Left' | 'Right';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'loading_model'
  | 'active'
  | 'permission_denied'
  | 'not_found'
  | 'error';

export type DemoPageId = 'workspace' | 'media' | 'spatial' | 'lab';

export type PeaceShortcutAction =
  | 'toggle_camera_preview'
  | 'reset_zoom'
  | 'toggle_quick_menu'
  | 'next_page'
  | 'toggle_control_panel'
  | 'play_beacon';

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface TrackedHand {
  handedness: HandednessLabel;
  confidence: number;
  landmarks: LandmarkPoint[]; // Mirrored normalized [0..1] if mirrorEnabled
  fingerStates: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  pinchRatio: number;
  twoFingerSpreadRatio: number;
  handScale: number;
}

export interface CalibrationBounds {
  minX: number; // normalized [0..1]
  maxX: number;
  minY: number;
  maxY: number;
}

export interface GestureSettings {
  sensitivity: number; // 0.5 to 3.0
  smoothing: number; // 0.1 (snappy) to 1.0 (ultra smooth)
  pinchThreshold: number; // 0.24 to 0.45
  mirrorCamera: boolean;
  showCameraPreview: boolean;
  showSkeleton: boolean;
  soundEnabled: boolean;
  peaceShortcut: PeaceShortcutAction;
  calibration: CalibrationBounds;
}

export interface LiveTelemetry {
  cameraStatus: CameraStatus;
  cameraResolution: string;
  cameraError: string | null;
  fps: number;
  gestureControlEnabled: boolean;
  gesturePausedByPalm: boolean;
  hands: TrackedHand[];
  activeGesture: GestureType;
  gestureProgress: number; // 0..1 for hold gestures (open palm / peace)
  cursorX: number;
  cursorY: number;
  isPinching: boolean;
  isDragging: boolean;
  zoomScale: number;
  lastTriggeredEvent: string | null;
  unlockedGestures: Record<GestureType, boolean>;
}

export const GESTURE_LABELS: Record<GestureType, string> = {
  idle: 'Standby',
  cursor_move: 'Index Cursor Move',
  pinch_click: 'Pinch Left Click',
  pinch_drag: 'Hold Pinch Drag',
  open_palm: 'Open Palm Toggle',
  two_finger_scroll: 'Two-Finger Scroll',
  closed_fist: 'Closed Fist Hold',
  two_hand_zoom: 'Two-Hand Zoom',
  swipe_left: 'Swipe Left',
  swipe_right: 'Swipe Right',
  peace_sign: 'Peace Shortcut',
};

export const PEACE_SHORTCUT_LABELS: Record<PeaceShortcutAction, string> = {
  toggle_quick_menu: 'Toggle Quick Action Menu',
  toggle_camera_preview: 'Toggle Camera Preview',
  reset_zoom: 'Reset Interface Zoom (100%)',
  next_page: 'Switch to Next Page',
  toggle_control_panel: 'Toggle Control Dashboard',
  play_beacon: 'Trigger Visual Beacon Pulse',
};

export const DEFAULT_SETTINGS: GestureSettings = {
  sensitivity: 1.35,
  smoothing: 0.48,
  pinchThreshold: 0.34,
  mirrorCamera: true,
  showCameraPreview: true,
  showSkeleton: true,
  soundEnabled: true,
  peaceShortcut: 'toggle_quick_menu',
  calibration: {
    minX: 0.16,
    maxX: 0.84,
    minY: 0.14,
    maxY: 0.82,
  },
};
