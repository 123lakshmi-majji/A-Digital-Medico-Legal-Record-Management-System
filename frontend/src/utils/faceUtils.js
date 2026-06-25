// src/utils/faceUtils.js

// Use the correct CDN path for face-api.js models
const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights/';
const LIBRARY_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
const LIBRARY_FALLBACK_URL = 'https://unpkg.com/face-api.js@0.22.2/dist/face-api.min.js';

let modelsLoaded = false;
let libraryLoadPromise = null;

// ---- Wait for the faceapi global to appear ----
const waitForGlobal = (timeout = 10000, interval = 200) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const check = () => {
      if (typeof window.faceapi !== 'undefined') {
        resolve(window.faceapi);
        return;
      }
      if (Date.now() - startTime > timeout) {
        reject(new Error('face-api.js library did not load in time. Please check your internet connection.'));
        return;
      }
      setTimeout(check, interval);
    };
    check();
  });
};

// ---- Dynamically load the face-api.js library ----
const loadLibrary = () => {
  if (typeof window.faceapi !== 'undefined') {
    return Promise.resolve(window.faceapi);
  }
  if (libraryLoadPromise) {
    return libraryLoadPromise;
  }

  libraryLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = LIBRARY_URL;
    script.async = true;

    script.onload = () => {
      console.log('✅ face-api.js library loaded from primary CDN');
      waitForGlobal().then(resolve).catch(reject);
    };

    script.onerror = () => {
      console.warn('⚠️ Failed to load from primary CDN, trying fallback...');
      const fallbackScript = document.createElement('script');
      fallbackScript.src = LIBRARY_FALLBACK_URL;
      fallbackScript.async = true;
      fallbackScript.onload = () => {
        console.log('✅ face-api.js library loaded from fallback CDN');
        waitForGlobal().then(resolve).catch(reject);
      };
      fallbackScript.onerror = () => {
        reject(new Error('face-api.js library could not be loaded from any CDN. Please check your internet connection.'));
      };
      document.head.appendChild(fallbackScript);
    };

    document.head.appendChild(script);
  });

  return libraryLoadPromise;
};

// ---- Load the face recognition models ----
export const loadFaceModels = async () => {
  const faceapiLib = await loadLibrary();
  if (!faceapiLib) {
    throw new Error('face-api.js library not available.');
  }

  if (modelsLoaded) return;

  try {
    console.log('🔄 Loading face recognition models from:', MODEL_URL);
    await faceapiLib.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapiLib.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapiLib.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
    modelsLoaded = true;
    console.log('✅ Face models loaded successfully');
  } catch (error) {
    console.error('❌ Face models loading failed:', error);
    throw new Error('Failed to load face recognition models. Please check your internet connection.');
  }
};

// ---- Alias for backward compatibility ----
export const preloadFaceModels = loadFaceModels;

// ---- Extract face descriptor from an image ----
export const extractFaceDescriptor = async (imageDataURL) => {
  const faceapiLib = await loadLibrary();
  if (!faceapiLib) {
    throw new Error('face-api.js library not available. Please refresh the page.');
  }

  await loadFaceModels();

  try {
    const img = await faceapiLib.fetchImage(imageDataURL);
    const detection = await faceapiLib
      .detectSingleFace(img)
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      throw new Error('No face detected in the image. Please try again with a clear front-facing photo.');
    }

    return Array.from(detection.descriptor);
  } catch (error) {
    console.error('Face descriptor extraction error:', error);
    throw error;
  }
};

// ---- Compare two face descriptors ----
export const compareFaceDescriptors = (desc1, desc2) => {
  const faceapiLib = window.faceapi;
  if (!faceapiLib) {
    throw new Error('face-api.js library not available.');
  }
  const dist = faceapiLib.euclideanDistance(desc1, desc2);
  const threshold = 0.6;
  return { distance: dist, match: dist < threshold };
};