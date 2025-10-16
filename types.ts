export type View = 'editing' | 'arranging' | 'batch_arranging';

export interface EditingOptions {
  gender: string;
  subject: string;
  clothing: string;
  hairstyle: string;
  background: string;
  beautifySkin: number;
  brightness: number;
}

export interface RestorationModes {
  colorize: boolean;
  removeScratches: boolean;
  sharpen: boolean;
  restoreColors: boolean;
}

export interface RestorationOptions {
  prompt: string;
  modes: RestorationModes;
  quality: number;
  isStudioMode: boolean;
}

export interface FaceSwapOptions {
  style: string;
  context: string;
  angle: string;
  lighting: string;
  aspectRatio: string;
}

export interface WrinkleRemovalOptions {
  brightness: number;
  blemishRemoval: number;
}

export interface ProfessionalRestorationOptions {
  customPrompt: string;
  restorationStyle: string;
}

// FIX: Add missing AdvancedRestorationOptions interface for the AdvancedRestorationPanel component.
export interface AdvancedRestorationOptions {
    colorize: boolean;
    adhereToFace: boolean;
    highQuality: boolean;
    sharpenWrinkles: boolean;
    redrawHair: boolean;
    isVietnamese: boolean;
    sharpenBackground: boolean;
    redrawClothing: boolean;
    gender: string;
    age: string;
    expression: string;
    headTurn: string;
    headTilt: string;
    gaze: string;
    customFramePrompt: string;
}


// FIX: Add missing IdolFaceSwapOptions interface for the IdolFaceSwapPanel component.
export interface IdolFaceSwapOptions {
  celebrityName: string;
}

export interface FamilyFaceSwapOptions {}

export interface SharpenOptions {
  sharpenLevel: number;
}

export interface ColorGradingOptions {
  category: 'All' | 'Nam' | 'Nữ' | 'Baby' | 'Già';
  removeBlemishes: boolean;
  neutralizeColorCast: boolean;
  evenSkinTone: boolean;
  removeForeheadWrinkles: boolean;
  removeEyeWrinkles: boolean;
  removeEyeBags: boolean;
  removeNasalWrinkles: boolean;
  removeNeckWrinkles: boolean;
  smoothDewySkin: boolean;
  whitenAndBrightenSkin: boolean;
  removeDoubleChin: boolean;
}

export interface BatchColorGradingOptions extends ColorGradingOptions {
  lightingCorrection: 'none' | 'fixOverexposure' | 'fixBacklight' | 'fixUnderexposure';
  autoColorCorrect: boolean;
}

export interface FaceExpressionOptions {
  faceRotation: 'Nhìn thẳng' | 'Xoay trái' | 'Xoay phải' | 'Ngước lên' | 'Cúi xuống';
  eyeControl: 'Mặc định' | 'Mở mắt' | 'Nhắm mắt' | 'Nhìn thẳng' | 'Nhìn trái' | 'Nhìn phải' | 'Nhìn lên' | 'Nhìn xuống';
  expression: 'Mặc định' | 'Thêm nụ cười' | 'Xóa nụ cười';
}

export interface CleanBackgroundOptions {
  mode: 'wires' | 'poles' | 'people' | 'description' | 'wires_and_poles' | 'dust' | 'glare' | 'watermarks';
  description?: string;
}

export interface BackgroundReplacementOptions {
  mode: 'description' | 'upload';
  description?: string;
  backgroundImage?: {
      base64: string;
      mimeType: string;
  };
}

export interface ProfessionalAIEditingOptions {
  // Skin
  blemishRemoval: number; // 0-100
  wrinkleRemoval: number; // 0-100
  skinTone: 'none' | 'evenOut' | 'reduceShine';
  
  // Face Contouring
  faceWidth: number; // -50 to 50
  jawline: number; // -50 to 50
  sharpenEyes: boolean;
  removeGlassGlare: boolean;
  whitenTeeth: boolean;
  addSmile: boolean;

  // Makeup
  makeupStyle: 'none' | 'natural' | 'glamorous';
  hairColor: string; // empty string for no change, or a color name/hex

  // Body
  waistSlimness: number; // 0-100
  hipWidth: number; // 0-100
  armSlimness: number; // 0-100
  legSlimness: number; // 0-100

  // Background
  backgroundAction: 'none' | 'transparent' | 'white' | 'description';
  backgroundDescription: string;
  addShadow: boolean;
}

export type ToolId = 'idPhoto' | 'photoRestoration' | 'faceSwap' | 'wrinkleRemoval' | 'professionalRestoration' | 'idolFaceSwap' | 'familyFaceSwap' | 'idPhotoBatch' | 'sharpen' | 'colorGrading' | 'faceExpression' | 'batchColorGrading' | 'cleanBackground' | 'backgroundReplacement' | 'professionalAIEditing';

export interface BatchImage {
    id: number;
    file: File;
    original: string; // data URL for preview
    edited: string | null;
    isLoading: boolean;
    error: string | null;
}

export type UserRole = 'basic' | 'plus' | 'premium';

export interface User {
  username: string;
  role: UserRole;
}