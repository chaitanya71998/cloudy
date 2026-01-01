import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {Folder} from '../services/firestore';
import {formatDate} from '../utils/format';
import {theme} from '../theme/theme';

interface FolderItemProps {
  folder: Folder;
  onPress: () => void;
  onLongPress?: () => void;
}

export const FolderItem: React.FC<FolderItemProps> = ({
  folder,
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
        <Text style={styles.icon}>📁</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.folderName} numberOfLines={1}>
          {folder.name}
        </Text>
        <Text style={styles.folderInfo}>
          {formatDate(folder.createdAt)}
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
  folderName: {
    ...theme.typography.body,
    marginBottom: theme.spacing.xs,
  },
  folderInfo: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});

