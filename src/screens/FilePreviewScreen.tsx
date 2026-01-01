import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
} from 'react-native';
import {Button} from '../components/Button';
import {File} from '../services/firestore';
import {S3Service} from '../services/s3';
import {FirestoreService} from '../services/firestore';
import {formatFileSize, formatDate, getFileIcon} from '../utils/format';
import {theme} from '../theme/theme';
import RNFS from 'react-native-fs';
import {Platform} from 'react-native';

interface FilePreviewScreenProps {
  file: File;
  onNavigateBack: () => void;
  onFileDeleted: () => void;
}

export const FilePreviewScreen: React.FC<FilePreviewScreenProps> = ({
  file,
  onNavigateBack,
  onFileDeleted,
}) => {
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    loadPreview();
  }, []);

  const loadPreview = async () => {
    try {
      setLoading(true);
      const url = await S3Service.getDownloadUrl(file.s3Key);
      setDownloadUrl(url);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load file');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!downloadUrl) return;

    setDownloading(true);
    try {
      const localPath = await S3Service.downloadFile(
        downloadUrl,
        file.fileName,
        progress => setDownloadProgress(progress),
      );

      Alert.alert(
        'Download Complete',
        `File saved to: ${localPath}`,
        [{text: 'OK'}],
      );
    } catch (error: any) {
      Alert.alert('Download Failed', error.message || 'Please try again');
    } finally {
      setDownloading(false);
      setDownloadProgress(0);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete File',
      `Are you sure you want to delete ${file.fileName}? This action cannot be undone.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await S3Service.deleteFile(file.s3Key);
              await FirestoreService.deleteFile(file.id, file.userId);
              onFileDeleted();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete file');
            }
          },
        },
      ],
    );
  };

  const isImage = file.fileType.startsWith('image/');
  const isVideo = file.fileType.startsWith('video/');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {file.fileName}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.previewContainer}>
              {isImage && downloadUrl ? (
                <Image
                  source={{uri: downloadUrl}}
                  style={styles.previewImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.placeholderContainer}>
                  <Text style={styles.placeholderIcon}>
                    {getFileIcon(file.fileType)}
                  </Text>
                  <Text style={styles.placeholderText}>
                    {isVideo ? 'Video preview not available' : 'Preview not available'}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.infoContainer}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>File Name</Text>
                <Text style={styles.infoValue}>{file.fileName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Size</Text>
                <Text style={styles.infoValue}>{formatFileSize(file.fileSize)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Type</Text>
                <Text style={styles.infoValue}>{file.fileType}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Uploaded</Text>
                <Text style={styles.infoValue}>{formatDate(file.createdAt)}</Text>
              </View>
            </View>

            {downloading && (
              <View style={styles.progressContainer}>
                <Text style={styles.progressText}>
                  Downloading... {downloadProgress.toFixed(0)}%
                </Text>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {width: `${downloadProgress}%`},
                    ]}
                  />
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.actions}>
        <Button
          title={downloading ? 'Downloading...' : 'Download'}
          onPress={handleDownload}
          disabled={loading || downloading || !downloadUrl}
          style={styles.actionButton}
        />
        <Button
          title="Delete"
          onPress={handleDelete}
          variant="danger"
          style={styles.actionButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    backgroundColor: theme.colors.backgroundDark,
  },
  backButton: {
    padding: theme.spacing.sm,
    marginRight: theme.spacing.md,
  },
  backText: {
    fontSize: 24,
    color: theme.colors.text,
  },
  title: {
    ...theme.typography.h2,
    flex: 1,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  previewContainer: {
    width: '100%',
    height: 300,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  placeholderText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  infoContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  infoValue: {
    ...theme.typography.body,
    flex: 1,
    textAlign: 'right',
  },
  progressContainer: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
  },
  progressText: {
    ...theme.typography.bodySmall,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  progressBar: {
    height: 8,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  actions: {
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.backgroundDark,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionButton: {
    marginBottom: theme.spacing.sm,
  },
});

