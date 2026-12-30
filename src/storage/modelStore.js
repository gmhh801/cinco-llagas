// ==========================================================================
// Persistencia offline en IndexedDB para modelos 3D (.glb) importados
// y calibración personalizada de los 5 puntos de las Llagas.
// ==========================================================================

const DB_NAME = 'cinco_llagas_3d_store';
const DB_VERSION = 1;
const STORE_NAME = 'models';
const KEY_MODEL = 'custom_crucifix_glb';
const KEY_CALIBRATION = 'cl_wound_calibration_v1';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomGlb(fileName, arrayBuffer) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(
      {
        name: fileName,
        buffer: arrayBuffer,
        savedAt: Date.now(),
      },
      KEY_MODEL
    );
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCustomGlb() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY_MODEL);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearCustomGlb() {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(KEY_MODEL);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
  localStorage.removeItem(KEY_CALIBRATION);
}

export function saveWoundCalibration(pointsMap) {
  try {
    localStorage.setItem(KEY_CALIBRATION, JSON.stringify(pointsMap));
  } catch {}
}

export function loadWoundCalibration() {
  try {
    const raw = localStorage.getItem(KEY_CALIBRATION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearWoundCalibration() {
  try {
    localStorage.removeItem(KEY_CALIBRATION);
  } catch {}
}
