import React, {useState, useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {StatusBar, StyleSheet, View} from 'react-native';
import {SplashScreen} from './screens/SplashScreen';
import {LoginScreen} from './screens/LoginScreen';
import {SignupScreen} from './screens/SignupScreen';
import {HomeScreen} from './screens/HomeScreen';
import {FileListScreen} from './screens/FileListScreen';
import {FilePreviewScreen} from './screens/FilePreviewScreen';
import {ProfileScreen} from './screens/ProfileScreen';
import {UploadBottomSheet} from './components/UploadBottomSheet';
import {AuthService} from './services/auth';
import {File} from './services/firestore';
import {theme} from './theme/theme';

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Login: undefined;
  Signup: undefined;
  Home: undefined;
  FileList: {folderId: string | null; folderName: string};
  FilePreview: {file: File};
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [uploadSheetVisible, setUploadSheetVisible] = useState(false);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = () => {
    const unsubscribe = AuthService.onAuthStateChanged(user => {
      setIsAuthenticated(!!user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  };

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  const handleUploadComplete = () => {
    // Refresh will be handled by individual screens
  };

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (isLoading) {
    return null;
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />
      <View style={styles.container}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: {backgroundColor: theme.colors.background},
          }}>
          {!isAuthenticated ? (
            <>
              <Stack.Screen name="Login">
                {props => (
                  <LoginScreen
                    {...props}
                    onLoginSuccess={() => setIsAuthenticated(true)}
                    onNavigateToSignup={() => props.navigation.navigate('Signup')}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="Signup">
                {props => (
                  <SignupScreen
                    {...props}
                    onSignupSuccess={() => setIsAuthenticated(true)}
                    onNavigateToLogin={() => props.navigation.navigate('Login')}
                  />
                )}
              </Stack.Screen>
            </>
          ) : (
            <>
              <Stack.Screen name="Home">
                {props => (
                  <HomeScreen
                    {...props}
                    onNavigateToFolder={(folderId, folderName) => {
                      setCurrentFolderId(folderId);
                      props.navigation.navigate('FileList', {
                        folderId,
                        folderName,
                      });
                    }}
                    onNavigateToFile={file => {
                      props.navigation.navigate('FilePreview', {file});
                    }}
                    onOpenUploadSheet={() => {
                      setCurrentFolderId(null);
                      setUploadSheetVisible(true);
                    }}
                    onNavigateToProfile={() => {
                      props.navigation.navigate('Profile');
                    }}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="FileList">
                {props => (
                  <FileListScreen
                    {...props}
                    folderId={props.route.params.folderId}
                    folderName={props.route.params.folderName}
                    onNavigateToFolder={(folderId, folderName) => {
                      setCurrentFolderId(folderId);
                      props.navigation.push('FileList', {
                        folderId,
                        folderName,
                      });
                    }}
                    onNavigateToFile={file => {
                      props.navigation.navigate('FilePreview', {file});
                    }}
                    onNavigateBack={() => props.navigation.goBack()}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="FilePreview">
                {props => (
                  <FilePreviewScreen
                    {...props}
                    file={props.route.params.file}
                    onNavigateBack={() => props.navigation.goBack()}
                    onFileDeleted={() => {
                      props.navigation.goBack();
                    }}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="Profile">
                {props => (
                  <ProfileScreen
                    {...props}
                    onNavigateBack={() => props.navigation.goBack()}
                    onLogout={() => setIsAuthenticated(false)}
                  />
                )}
              </Stack.Screen>
            </>
          )}
        </Stack.Navigator>

        <UploadBottomSheet
          visible={uploadSheetVisible}
          onClose={() => setUploadSheetVisible(false)}
          folderId={currentFolderId}
          onUploadComplete={handleUploadComplete}
        />
      </View>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});

export default App;

