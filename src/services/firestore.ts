import firestore from '@react-native-firebase/firestore';
import {AuthService} from './auth';

export interface User {
  id: string;
  name: string;
  email: string;
  plan: string;
  totalStorage: number;
  usedStorage: number;
  createdAt: number;
}

export interface File {
  id: string;
  userId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  folderId: string | null;
  s3Key: string;
  createdAt: number;
}

export interface Folder {
  id: string;
  userId: string;
  name: string;
  parentFolderId: string | null;
  createdAt: number;
}

export const FirestoreService = {
  // User operations
  async createUser(userId: string, email: string, name: string) {
    const userData: Omit<User, 'id'> = {
      name,
      email,
      plan: 'free',
      totalStorage: 5 * 1024 * 1024 * 1024, // 5GB in bytes
      usedStorage: 0,
      createdAt: Date.now(),
    };
    await firestore().collection('users').doc(userId).set(userData);
    return {id: userId, ...userData};
  },

  async getUser(userId: string): Promise<User | null> {
    const doc = await firestore().collection('users').doc(userId).get();
    if (!doc.exists) return null;
    return {id: doc.id, ...doc.data()} as User;
  },

  async updateUserStorage(userId: string, usedStorage: number) {
    await firestore()
      .collection('users')
      .doc(userId)
      .update({usedStorage});
  },

  // File operations
  async getFiles(userId: string, folderId: string | null = null) {
    let query = firestore()
      .collection('files')
      .where('userId', '==', userId);

    if (folderId === null) {
      query = query.where('folderId', '==', null);
    } else {
      query = query.where('folderId', '==', folderId);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as File[];
  },

  async getRecentFiles(userId: string, limit: number = 10) {
    const snapshot = await firestore()
      .collection('files')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as File[];
  },

  async createFile(fileData: Omit<File, 'id'>) {
    const docRef = await firestore().collection('files').add(fileData);
    return {id: docRef.id, ...fileData};
  },

  async deleteFile(fileId: string, userId: string) {
    const file = await firestore().collection('files').doc(fileId).get();
    if (!file.exists || file.data()?.userId !== userId) {
      throw new Error('File not found or unauthorized');
    }
    await firestore().collection('files').doc(fileId).delete();
    return file.data() as File;
  },

  // Folder operations
  async getFolders(userId: string, parentFolderId: string | null = null) {
    let query = firestore()
      .collection('folders')
      .where('userId', '==', userId);

    if (parentFolderId === null) {
      query = query.where('parentFolderId', '==', null);
    } else {
      query = query.where('parentFolderId', '==', parentFolderId);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Folder[];
  },

  async createFolder(folderData: Omit<Folder, 'id'>) {
    const docRef = await firestore().collection('folders').add(folderData);
    return {id: docRef.id, ...folderData};
  },

  async deleteFolder(folderId: string, userId: string) {
    // Deleting the folder document triggers the `onFolderDeleted` Cloud Function
    // which handles the recursive deletion of all contents.
    const folder = await firestore().collection('folders').doc(folderId).get();
    if (!folder.exists || folder.data()?.userId !== userId) {
      throw new Error('Folder not found or unauthorized');
    }
    await firestore().collection('folders').doc(folderId).delete();
  },
};

