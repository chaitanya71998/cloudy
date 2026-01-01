import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import {FileItem} from '../components/FileItem';
import {FolderItem} from '../components/FolderItem';
import {LoadingSpinner} from '../components/LoadingSpinner';
import {AuthService} from '../services/auth';
import {FirestoreService, File, Folder} from '../services/firestore';
import {theme} from '../theme/theme';

interface FileListScreenProps {
  folderId: string | null;
  folderName: string;
  onNavigateToFolder: (folderId: string, folderName: string) => void;
  onNavigateToFile: (file: File) => void;
  onNavigateBack: () => void;
}

export const FileListScreen: React.FC<FileListScreenProps> = ({
  folderId,
  folderName,
  onNavigateToFolder,
  onNavigateToFile,
  onNavigateBack,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) return;

      const [filesData, foldersData] = await Promise.all([
        FirestoreService.getFiles(currentUser.uid, folderId),
        FirestoreService.getFolders(currentUser.uid, folderId),
      ]);

      setFiles(filesData);
      setFolders(foldersData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [folderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleDeleteFile = async (file: File) => {
    Alert.alert(
      'Delete File',
      `Are you sure you want to delete ${file.fileName}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await FirestoreService.deleteFile(file.id, file.userId);
              loadData();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ],
    );
  };

  const handleDeleteFolder = async (folder: Folder) => {
    Alert.alert(
      'Delete Folder',
      `Are you sure you want to delete ${folder.name}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await FirestoreService.deleteFolder(folder.id, folder.userId);
              loadData();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const allItems = [
    ...folders.map(f => ({type: 'folder' as const, data: f})),
    ...files.map(f => ({type: 'file' as const, data: f})),
  ].sort((a, b) => {
    // Folders first, then by creation date
    if (a.type !== b.type) {
      return a.type === 'folder' ? -1 : 1;
    }
    return b.data.createdAt - a.data.createdAt;
  });

  const renderItem = ({item}: {item: {type: 'folder' | 'file'; data: any}}) => {
    if (item.type === 'folder') {
      return (
        <FolderItem
          folder={item.data}
          onPress={() => onNavigateToFolder(item.data.id, item.data.name)}
          onLongPress={() => handleDeleteFolder(item.data)}
        />
      );
    }
    return (
      <FileItem
        file={item.data}
        onPress={() => onNavigateToFile(item.data)}
        onLongPress={() => handleDeleteFile(item.data)}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {folderName}
        </Text>
        <View style={styles.placeholder} />
      </View>

      {allItems.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📁</Text>
          <Text style={styles.emptyText}>This folder is empty</Text>
        </View>
      ) : (
        <FlatList
          data={allItems}
          renderItem={renderItem}
          keyExtractor={item => `${item.type}-${item.data.id}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
            />
          }
        />
      )}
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
  listContent: {
    padding: theme.spacing.lg,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xxl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    ...theme.typography.h3,
    color: theme.colors.textSecondary,
  },
});

