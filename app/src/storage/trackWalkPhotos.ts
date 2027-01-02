import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';

const WEB_PHOTO_MAX_EDGE = 1280;

function isDataUri(uri: string): boolean {
  return uri.startsWith('data:');
}

async function persistWebPhoto(sourceUri: string): Promise<string> {
  if (isDataUri(sourceUri)) return sourceUri;

  try {
    const manipulated = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: WEB_PHOTO_MAX_EDGE } }],
      {
        compress: 0.7,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      }
    );
    if (manipulated.base64) {
      return `data:image/jpeg;base64,${manipulated.base64}`;
    }
  } catch {
    // Fall through to a raw data-URI read when the compressor cannot use the picker URI.
  }

  const response = await fetch(sourceUri);
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read image data'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Copy picker/camera URIs into durable storage so they survive
 * after the original temp URI is gone.
 *
 * Native builds write into the app document directory. Web has no
 * documentDirectory, so photos are stored as compressed data URIs.
 */
export async function persistTrackWalkPhotos(sourceUris: string[]): Promise<string[]> {
  if (sourceUris.length === 0) return [];

  const dir = FileSystem.documentDirectory;
  if (!dir) {
    if (Platform.OS !== 'web') {
      throw new Error('No document directory');
    }
    const persisted: string[] = [];
    for (const uri of sourceUris) {
      persisted.push(await persistWebPhoto(uri));
    }
    return persisted;
  }

  const persisted: string[] = [];
  for (let i = 0; i < sourceUris.length; i++) {
    const ext = sourceUris[i].split('.').pop()?.split('?')[0] || 'jpg';
    const dest = `${dir}track_walk_${Date.now()}_${i}.${ext}`;
    await FileSystem.copyAsync({ from: sourceUris[i], to: dest });
    persisted.push(dest);
  }
  return persisted;
}
