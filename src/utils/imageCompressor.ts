/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Compresses an image represented as a base64 string using an HTML5 Canvas.
 * Keeps aspect ratio intact and outputs a super lightweight JPEG image.
 * Falls back to returning the original string if any stage fails or if it is not an image (e.g., video data).
 */
export function compressImage(
  imageSource: string,
  maxWidth: number,
  maxHeight: number,
  quality: number = 0.7
): Promise<string> {
  return new Promise((resolve) => {
    if (!imageSource || (!imageSource.startsWith('data:image') && !imageSource.startsWith('blob:'))) {
      resolve(imageSource);
      return;
    }

    const img = new Image();
    img.src = imageSource;
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Calculate optimal size keeping aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSource);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Scale down to lightweight jpeg
        const output = canvas.toDataURL('image/jpeg', quality);
        resolve(output);
      } catch (err) {
        console.error('Error in Canvas image compression:', err);
        resolve(imageSource);
      }
    };
    img.onerror = (err) => {
      console.error('Image element failed to load for compression:', err);
      resolve(imageSource);
    };
  });
}
