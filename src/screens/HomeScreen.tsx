import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import {StorageProgress} from '../components/StorageProgress';
import {FileItem} from '../components/FileItem';
import {FolderItem} from '../components/FolderItem';
import {LoadingSpinner} from '../components/LoadingSpinner';
import {AuthService} from '../services/auth';
import {FirestoreService, User, File, Folder} from '../services/firestore';
import {theme} from '../theme/theme';

interface HomeScreenProps {
  onNavigateToFolder: (folderId: string, folderName: string) => void;
  onNavigateToFile: (file: File) => void;
  onOpenUploadSheet: () => void;
  onNavigateToProfile: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToFolder,
  onNavigateToFile,
  onOpenUploadSheet,
  onNavigateToProfile,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [recentFiles, setRecentFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) return;

      const [userData, foldersData, recentFilesData] = await Promise.all([
        FirestoreService.getUser(currentUser.uid),
        FirestoreService.getFolders(currentUser.uid, null),
        FirestoreService.getRecentFiles(currentUser.uid, 5),
      ]);

      setUser(userData);
      setFolders(foldersData);
      setRecentFiles(recentFilesData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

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

  if (loading) {
    return <LoadingSpinner />;
  }

  const currentUser = AuthService.getCurrentUser();
  const userInitials = currentUser?.displayName
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase() || 'U';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back</Text>
          <Text style={styles.userName}>
            {currentUser?.displayName || 'User'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.avatar}
          onPress={onNavigateToProfile}>
          <Text style={styles.avatarText}>{userInitials}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }>
        {user && (
          <StorageProgress used={user.usedStorage} total={user.totalStorage} />
        )}

        {folders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Folders</Text>
            {folders.map(folder => (
              <FolderItem
                key={folder.id}
                folder={folder}
                onPress={() => onNavigateToFolder(folder.id, folder.name)}
              />
            ))}
          </View>
        )}

        {recentFiles.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Files</Text>
            {recentFiles.map(file => (
              <FileItem
                key={file.id}
                file={file}
                onPress={() => onNavigateToFile(file)}
                onLongPress={() => handleDeleteFile(file)}
              />
            ))}
          </View>
        )}

        {folders.length === 0 && recentFiles.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📁</Text>
            <Text style={styles.emptyText}>No files yet</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to upload your first file
            </Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={onOpenUploadSheet}
        activeOpacity={0.8}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    backgroundColor: theme.colors.backgroundDark,
  },
  greeting: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  userName: {
    ...theme.typography.h2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...theme.typography.body,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h3,
    marginBottom: theme.spacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xxl,
    minHeight: 300,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    ...theme.typography.h3,
    marginBottom: theme.spacing.sm,
  },
  emptySubtext: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.lg,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.lg,
  },
  fabText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
  },
});

