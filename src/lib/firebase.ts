import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { BLUEPRINT_LIMITS } from '../types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode the selected image file.'));
    };
    img.src = url;
  });
}

async function compressImageForStore(file: File): Promise<{
  blob: Blob;
  dataUrl: string;
}> {
  const img = await loadImageElement(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not process the selected image.');
  }

  let maxDim = 900;
  let quality = 0.8;
  const maxDataUrlChars = Math.min(240000, BLUEPRINT_LIMITS.IMAGE_URL_MAX - 1000);

  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || 1) * scale));
    const height = Math.max(1, Math.round((img.height || 1) * scale));

    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= maxDataUrlChars || attempt === 4) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
          'image/jpeg',
          quality
        );
      });
      if (dataUrl.length > BLUEPRINT_LIMITS.IMAGE_URL_MAX) {
        throw new Error('Image is still too large after compression. Please pick a smaller photo.');
      }
      return { blob, dataUrl };
    }

    maxDim = Math.round(maxDim * 0.78);
    quality = Math.max(0.5, quality - 0.08);
  }

  throw new Error('Unable to compress the selected image.');
}

export async function uploadProductImageFile(
  file: File,
  productIdHint: string
): Promise<{ url: string; via: 'storage' | 'embedded' }> {
  const { blob, dataUrl } = await compressImageForStore(file);
  const safeName =
    productIdHint.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) ||
    'handbag';

  try {
    const objectRef = ref(storage, `products/${safeName}-${Date.now()}.jpg`);
    const uploadTask = uploadBytes(objectRef, blob, { contentType: 'image/jpeg' }).then(() =>
      getDownloadURL(objectRef)
    );
    const timeoutTask = new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('Storage upload timed out')), 4500);
    });
    const downloadUrl = await Promise.race([uploadTask, timeoutTask]);
    return { url: downloadUrl, via: 'storage' };
  } catch {
    return { url: dataUrl, via: 'embedded' };
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
      return false;
    }
    // Permission denied from server confirms network & Firestore project connectivity.
    return true;
  }
}

void testConnection();
