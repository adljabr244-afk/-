/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime: string;
  webViewLink?: string;
  thumbnailLink?: string;
  iconLink?: string;
}

/**
 * Lists files and folders from Google Drive
 * @param accessToken OAuth access token
 * @param parentId Optional parent folder ID to list contents of
 * @param searchQuery Optional search string
 */
export const listDriveFiles = async (
  accessToken: string,
  parentId?: string,
  searchQuery?: string
): Promise<DriveFile[]> => {
  let q = 'trashed = false';
  
  if (parentId) {
    q += ` and '${parentId}' in parents`;
  }
  
  if (searchQuery) {
    // Escape single quotes in search query
    const escapedQuery = searchQuery.replace(/'/g, "\\'");
    q += ` and name contains '${escapedQuery}'`;
  }

  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.append('q', q);
  url.searchParams.append('pageSize', '100');
  url.searchParams.append(
    'fields',
    'nextPageToken, files(id, name, mimeType, size, createdTime, webViewLink, thumbnailLink, iconLink)'
  );
  url.searchParams.append('orderBy', 'folder,name');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to fetch Google Drive files: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data.files || [];
};

/**
 * Creates a folder inside Google Drive
 * @param accessToken OAuth access token
 * @param folderName Name of the folder to create
 * @param parentId Optional parent folder ID
 */
export const createDriveFolder = async (
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<DriveFile> => {
  const metadata: { name: string; mimeType: string; parents?: string[] } = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };

  if (parentId) {
    metadata.parents = [parentId];
  }

  const response = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to create folder on Google Drive: ${response.statusText}`
    );
  }

  return response.json();
};

/**
 * Deletes a file or folder from Google Drive
 * @param accessToken OAuth access token
 * @param fileId Parent file or folder ID
 */
export const deleteDriveFile = async (
  accessToken: string,
  fileId: string
): Promise<void> => {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to delete file from Google Drive: ${response.statusText}`
    );
  }
};

/**
 * Uploads a file to Google Drive (using standard Multipart upload)
 * @param accessToken OAuth access token
 * @param file The file object from browser input
 * @param parentId Optional parent folder ID to upload into
 */
export const uploadFileToDrive = async (
  accessToken: string,
  file: File,
  parentId?: string
): Promise<DriveFile> => {
  const metadata: { name: string; parents?: string[] } = {
    name: file.name,
  };

  if (parentId) {
    metadata.parents = [parentId];
  }

  const boundary = '3o22lf_drive_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  // Read file as ArrayBuffer
  const fileReader = new FileReader();
  const arrayBufferPromise = new Promise<ArrayBuffer>((resolve, reject) => {
    fileReader.onload = () => resolve(fileReader.result as ArrayBuffer);
    fileReader.onerror = () => reject(fileReader.error);
  });
  fileReader.readAsArrayBuffer(file);
  const fileBytes = await arrayBufferPromise;

  const metadataPart = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`;
  const mediaPartHeader = `\r\n${delimiter}Content-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`;
  
  // Assemble parts using Blob to preserve raw bytes correctly
  const bodyBlob = new Blob([
    metadataPart,
    mediaPartHeader,
    new Uint8Array(fileBytes),
    closeDelimiter
  ]);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBlob,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to upload file to Google Drive: ${response.statusText}`
    );
  }

  return response.json();
};
