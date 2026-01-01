import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import {launchImageLibrary, launchCamera, MediaType} from 'react-native-image-picker';
import {S3Service} from '../services/s3';
import {FirestoreService} from '../services/firestore';
import {AuthService} from '../services/auth';
import {theme} from '../theme/theme';

interface UploadBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  folderId?: string | null;
  onUploadComplete: () => void;
}

export const UploadBottomSheet: React.FC<UploadBottomSheetProps> = ({
  visible,
  onClose,
  folderId = null,
  onUploadComplete,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleUpload = async (
    fileUri: string,
    fileName: string,
    fileType: string,
    fileSize: number,
  ) => {
    try {
      setUploading(true);
      setUploadProgress(0);

      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      // Get upload URL from Cloud Function
      const {uploadUrl, s3Key} = await S3Service.getUploadUrl(
        fileName,
        fileType,
        fileSize,
        folderId,
      );

      // Upload to S3
      await S3Service.uploadFile(
        fileUri,
        uploadUrl,
        fileType,
        progress => setUploadProgress(progress),
      );

      // Save metadata to Firestore
      await FirestoreService.createFile({
        userId: currentUser.uid,
        fileName,
        fileType,
        fileSize,
        folderId,
        s3Key,
        createdAt: Date.now(),
      });

      // Update user storage
      const user = await FirestoreService.getUser(currentUser.uid);
      if (user) {
        const newUsedStorage = user.usedStorage + fileSize;
        await FirestoreService.updateUserStorage(currentUser.uid, newUsedStorage);
      }

      Alert.alert('Success', 'File uploaded successfully');
      onUploadComplete();
      onClose();
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message || 'Please try again');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });

      if (result[0]) {
        const file = result[0];
        await handleUpload(
          file.uri,
          file.name || 'document',
          file.type || 'application/octet-stream',
          file.size || 0,
        );
      }
    } catch (error: any) {
      if (DocumentPicker.isCancel(error)) {
        // User cancelled
      } else {
        Alert.alert('Error', error.message || 'Failed to pick document');
      }
    }
  };

  const handlePickImage = async (useCamera: boolean = false) => {
    const options = {
      mediaType: 'photo' as MediaType,
      quality: 0.8,
      includeBase64: false,
    };

    try {
      const result = useCamera
        ? await launchCamera(options)
        : await launchImageLibrary(options);

      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        await handleUpload(
          asset.uri || '',
          asset.fileName || `image_${Date.now()}.jpg`,
          asset.type || 'image/jpeg',
          asset.fileSize || 0,
        );
      }
    } catch (error: any) {
      if (error.code !== 'E_PERMISSION_MISSING' && error.code !== 'E_PICKER_CANCELLED') {
        Alert.alert('Error', error.message || 'Failed to pick image');
      }
    }
  };

  const handlePickVideo = async () => {
    const options = {
      mediaType: 'video' as MediaType,
      quality: 0.8,
      includeBase64: false,
    };

    try {
      const result = await launchImageLibrary(options);

      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        await handleUpload(
          asset.uri || '',
          asset.fileName || `video_${Date.now()}.mp4`,
          asset.type || 'video/mp4',
          asset.fileSize || 0,
        );
      }
    } catch (error: any) {
      if (error.code !== 'E_PICKER_CANCELLED') {
        Alert.alert('Error', error.message || 'Failed to pick video');
      }
    }
  };

  const handleCreateFolder = () => {
    Alert.prompt(
      'Create Folder',
      'Enter folder name',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Create',
          onPress: async (folderName) => {
            if (!folderName || !folderName.trim()) {
              Alert.alert('Error', 'Folder name cannot be empty');
              return;
            }

            try {
              const currentUser = AuthService.getCurrentUser();
              if (!currentUser) {
                throw new Error('User not authenticated');
              }

              await FirestoreService.createFolder({
                userId: currentUser.uid,
                name: folderName.trim(),
                parentFolderId: folderId,
                createdAt: Date.now(),
              });

              Alert.alert('Success', 'Folder created successfully');
              onUploadComplete();
              onClose();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to create folder');
            }
          },
        },
      ],
      'plain-text',
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Upload File</Text>

          {uploading ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator
                size="large"
                color={theme.colors.primary}
                style={styles.uploadSpinner}
              />
              <Text style={styles.uploadText}>
                Uploading... {uploadProgress.toFixed(0)}%
              </Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {width: `${uploadProgress}%`},
                  ]}
                />
              </View>
            </View>
          ) : (
            <View style={styles.options}>
              <TouchableOpacity
                style={styles.option}
                onPress={() => handlePickImage(false)}>
                <Text style={styles.optionIcon}>📷</Text>
                <Text style={styles.optionText}>Upload Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.option}
                onPress={() => handlePickImage(true)}>
                <Text style={styles.optionIcon}>📸</Text>
                <Text style={styles.optionText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.option}
                onPress={handlePickVideo}>
                <Text style={styles.optionIcon}>🎥</Text>
                <Text style={styles.optionText}>Upload Video</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.option}
                onPress={handlePickDocument}>
                <Text style={styles.optionIcon}>📄</Text>
                <Text style={styles.optionText}>Upload Document</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.option}
                onPress={handleCreateFolder}>
                <Text style={styles.optionIcon}>📁</Text>
                <Text style={styles.optionText}>Create Folder</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h2,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  uploadingContainer: {
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  uploadSpinner: {
    marginBottom: theme.spacing.md,
  },
  uploadText: {
    ...theme.typography.body,
    marginBottom: theme.spacing.md,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  option: {
    width: '48%',
    backgroundColor: theme.colors.backgroundDark,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  optionIcon: {
    fontSize: 32,
    marginBottom: theme.spacing.sm,
  },
  optionText: {
    ...theme.typography.body,
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  cancelText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
});

