import auth from '@react-native-firebase/auth';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {Storage} from '../utils/storage';

// Configure Google Sign-In
// Note: Replace 'YOUR_WEB_CLIENT_ID' with your actual Google OAuth Web Client ID
// You can find this in Firebase Console > Authentication > Sign-in method > Google
GoogleSignin.configure({
  webClientId: 'YOUR_WEB_CLIENT_ID', // Replace with your Google OAuth client ID
});

export const AuthService = {
  async signUp(email: string, password: string, name: string) {
    try {
      const userCredential = await auth().createUserWithEmailAndPassword(
        email,
        password,
      );
      await userCredential.user.updateProfile({displayName: name});
      return userCredential.user;
    } catch (error: any) {
      throw new Error(error.message || 'Sign up failed');
    }
  },

  async signIn(email: string, password: string) {
    try {
      const userCredential = await auth().signInWithEmailAndPassword(
        email,
        password,
      );
      await Storage.setItem('userId', userCredential.user.uid);
      return userCredential.user;
    } catch (error: any) {
      throw new Error(error.message || 'Sign in failed');
    }
  },

  async signInWithGoogle() {
    try {
      await GoogleSignin.hasPlayServices();
      const {idToken} = await GoogleSignin.signIn();
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const userCredential = await auth().signInWithCredential(
        googleCredential,
      );
      await Storage.setItem('userId', userCredential.user.uid);
      return userCredential.user;
    } catch (error: any) {
      throw new Error(error.message || 'Google sign in failed');
    }
  },

  async signOut() {
    try {
      await auth().signOut();
      await Storage.removeItem('userId');
    } catch (error: any) {
      throw new Error(error.message || 'Sign out failed');
    }
  },

  getCurrentUser() {
    return auth().currentUser;
  },

  onAuthStateChanged(callback: (user: any) => void) {
    return auth().onAuthStateChanged(callback);
  },
};

