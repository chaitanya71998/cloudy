import { FirestoreService } from './firestore';
import firestore from '@react-native-firebase/firestore';

// Mock the core firestore client
jest.mock('@react-native-firebase/firestore', () => {
  const mockDocGet = jest.fn();
  const mockDocDelete = jest.fn();

  const mockDoc = jest.fn(() => ({
    get: mockDocGet,
    delete: mockDocDelete,
  }));

  const mockCollection = jest.fn(() => ({
    doc: mockDoc,
  }));

  return () => ({
    collection: mockCollection,
  });
});

// Get a reference to the mock functions
const firestoreMock = firestore();
const mockCollection = firestoreMock.collection;
const mockDoc = mockCollection().doc;
const mockDocGet = mockDoc().get;
const mockDocDelete = mockDoc().delete;

describe('FirestoreService', () => {
  beforeEach(() => {
    // Clear mock history before each test
    jest.clearAllMocks();
  });

  describe('deleteFolder', () => {
    const folderId = 'test-folder-id';
    const userId = 'test-user-id';

    it('should delete a folder document successfully', async () => {
      // Mock the folder lookup to return an existing folder
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ userId }),
      });

      await FirestoreService.deleteFolder(folderId, userId);

      // Verify that the correct collection and document were targeted
      expect(mockCollection).toHaveBeenCalledWith('folders');
      expect(mockDoc).toHaveBeenCalledWith(folderId);

      // Verify that the delete function was called
      expect(mockDocDelete).toHaveBeenCalledTimes(1);
    });

    it('should throw an error if the folder does not exist', async () => {
      // Mock the folder lookup to simulate a missing folder
      mockDocGet.mockResolvedValue({
        exists: false,
      });

      // Expect the function to throw an error
      await expect(FirestoreService.deleteFolder(folderId, userId)).rejects.toThrow(
        'Folder not found or unauthorized'
      );

      // Verify that delete was not called
      expect(mockDocDelete).not.toHaveBeenCalled();
    });

    it('should throw an error if the user is unauthorized', async () => {
      // Mock the folder lookup to return a folder owned by another user
      mockDocGet.mockResolvedValue({
        exists: true,
        data: () => ({ userId: 'another-user-id' }),
      });

      await expect(FirestoreService.deleteFolder(folderId, userId)).rejects.toThrow(
        'Folder not found or unauthorized'
      );

      expect(mockDocDelete).not.toHaveBeenCalled();
    });
  });
});
