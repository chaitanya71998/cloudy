import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {File} from '../services/firestore';
import {formatFileSize, formatDate, getFileIcon} from '../utils/format';
import {theme} from '../theme/theme';

interface FileItemProps {
  file: File;
  onPress: () => void;
  onLongPress?: () => void;
}

export const FileItem: React.FC<FileItemProps> = ({
  file,
  onPress,
  onLongPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{getFileIcon(file.fileType)}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.fileName} numberOfLines={1}>
          {file.fileName}
        </Text>
        <Text style={styles.fileInfo}>
          {formatFileSize(file.fileSize)} • {formatDate(file.createdAt)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  icon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  fileName: {
    ...theme.typography.body,
    marginBottom: theme.spacing.xs,
  },
  fileInfo: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});

