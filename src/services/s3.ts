import axios from 'axios';
import functions from '@react-native-firebase/functions';
import RNFS from 'react-native-fs';
import {AuthService} from './auth';

export const S3Service = {
  async getUploadUrl(
    fileName: string,
    fileType: string,
    fileSize: number,
    folderId: string | null = null,
  ): Promise<{uploadUrl: string; s3Key: string}> {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const token = await user.getIdToken();
      const getUploadUrlFunction = functions().httpsCallable('getUploadUrl');

      const result = await getUploadUrlFunction({
        fileName,
        fileType,
        fileSize,
        folderId,
      });

      return result.data;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get upload URL');
    }
  },

  async uploadFile(
    fileUri: string,
    uploadUrl: string,
    fileType: string,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    try {
      // Read file as base64 and convert to blob for upload
      const fileData = await RNFS.readFile(fileUri, 'base64');
      
      // Convert base64 to blob for axios
      const byteCharacters = atob(fileData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      await axios.put(uploadUrl, byteArray, {
        headers: {
          'Content-Type': fileType,
        },
        onUploadProgress: progressEvent => {
          if (onProgress && progressEvent.total) {
            const progress =
              (progressEvent.loaded / progressEvent.total) * 100;
            onProgress(progress);
          }
        },
      });
    } catch (error: any) {
      throw new Error(error.message || 'File upload failed');
    }
  },

  async getDownloadUrl(s3Key: string): Promise<string> {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const getDownloadUrlFunction = functions().httpsCallable('getDownloadUrl');
      const result = await getDownloadUrlFunction({s3Key});

      return result.data.downloadUrl;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to get download URL');
    }
  },

  async downloadFile(
    downloadUrl: string,
    fileName: string,
    onProgress?: (progress: number) => void,
  ): Promise<string> {
    try {
      const downloadPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;

      const download = RNFS.downloadFile({
        fromUrl: downloadUrl,
        toFile: downloadPath,
        progress: res => {
          if (onProgress && res.contentLength) {
            const progress = (res.bytesWritten / res.contentLength) * 100;
            onProgress(progress);
          }
        },
      });

      const result = await download.promise;
      if (result.statusCode === 200) {
        return downloadPath;
      } else {
        throw new Error('Download failed');
      }
    } catch (error: any) {
      throw new Error(error.message || 'File download failed');
    }
  },

  async deleteFile(s3Key: string): Promise<void> {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const deleteFileFunction = functions().httpsCallable('deleteFile');
      await deleteFileFunction({s3Key});
    } catch (error: any) {
      throw new Error(error.message || 'File deletion failed');
    }
  },
};

