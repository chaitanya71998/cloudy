# Cloudy Setup Guide

This guide will walk you through setting up the Cloudy app step by step.

## Prerequisites

- Node.js 16 or higher
- React Native CLI
- Xcode (for iOS development)
- Android Studio (for Android development)
- Firebase account
- AWS account

## Step 1: Install Dependencies

```bash
npm install
cd functions && npm install && cd ..
```

## Step 2: Firebase Project Setup

### 2.1 Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name: "Cloudy" (or your preferred name)
4. Follow the setup wizard

### 2.2 Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click **Get Started**
3. Enable **Email/Password** sign-in method
4. Enable **Google** sign-in method
5. For Google Sign-In:
   - Add your app's package name
   - Download the configuration file
   - Get your **Web Client ID** from Google Cloud Console

### 2.3 Create Firestore Database

1. Go to **Firestore Database**
2. Click **Create database**
3. Start in **production mode** (we'll add rules later)
4. Choose a location

### 2.4 Download Configuration Files

1. Go to **Project Settings** (gear icon)
2. Under "Your apps", add:
   - **Android app**: Package name `com.cloudy` (or your choice)
   - **iOS app**: Bundle ID `com.cloudy` (or your choice)
3. Download:
   - `google-services.json` → Place in `android/app/`
   - `GoogleService-Info.plist` → Place in `ios/` directory

## Step 3: AWS S3 Setup

### 3.1 Create S3 Bucket

1. Go to [AWS Console](https://console.aws.amazon.com/)
2. Navigate to **S3**
3. Click **Create bucket**
4. Name: `cloudy-storage` (or your choice)
5. Region: Choose closest to you
6. **Uncheck** "Block all public access" (we'll use signed URLs)
7. Create bucket

### 3.2 Create IAM User

1. Go to **IAM** → **Users**
2. Click **Add users**
3. Username: `cloudy-s3-user`
4. Select **Programmatic access**
5. Click **Next: Permissions**
6. Attach policy: `AmazonS3FullAccess` (or create custom policy)
7. Create user and **save credentials**:
   - Access Key ID
   - Secret Access Key

### 3.3 Configure CORS (Optional but recommended)

Add this CORS configuration to your S3 bucket:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

## Step 4: Configure Firebase Functions

### 4.1 Install Firebase CLI

```bash
npm install -g firebase-tools
```

### 4.2 Login to Firebase

```bash
firebase login
```

### 4.3 Initialize Firebase in Project

```bash
firebase init
```

Select:
- ✅ Functions
- ✅ Firestore

### 4.4 Set AWS Configuration

```bash
cd functions
firebase functions:config:set aws.access_key_id="YOUR_ACCESS_KEY_ID"
firebase functions:config:set aws.secret_access_key="YOUR_SECRET_ACCESS_KEY"
firebase functions:config:set aws.region="us-east-1"  # Your S3 region
firebase functions:config:set aws.bucket_name="cloudy-storage"  # Your bucket name
cd ..
```

## Step 5: Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

## Step 6: Deploy Cloud Functions

```bash
cd functions
npm run deploy
cd ..
```

## Step 7: Update App Configuration

### 7.1 Update Google Sign-In Client ID

Edit `src/services/auth.ts`:

```typescript
GoogleSignin.configure({
  webClientId: 'YOUR_WEB_CLIENT_ID_HERE', // From Firebase Console
});
```

### 7.2 Android Configuration

1. Add to `android/build.gradle`:
```gradle
buildscript {
    dependencies {
        classpath 'com.google.gms:google-services:4.3.15'
    }
}
```

2. Add to `android/app/build.gradle`:
```gradle
apply plugin: 'com.google.gms.google-services'
```

### 7.3 iOS Configuration

1. Install pods:
```bash
cd ios && pod install && cd ..
```

2. In Xcode, add Google Sign-In capability

## Step 8: Run the App

### iOS
```bash
npm run ios
```

### Android
```bash
npm run android
```

## Troubleshooting

### Firebase Not Initialized
- Ensure `google-services.json` and `GoogleService-Info.plist` are in correct locations
- Rebuild the app after adding these files

### AWS S3 Errors
- Verify IAM user has correct permissions
- Check bucket name and region match configuration
- Ensure CORS is configured if needed

### Google Sign-In Issues
- Verify Web Client ID is correct
- Check package name/bundle ID matches Firebase configuration
- Ensure SHA-1 fingerprint is added to Firebase (Android)

### Upload Failures
- Check file size limits
- Verify storage quota not exceeded
- Check network connectivity

## Testing

1. Create a test account
2. Upload a small file
3. Verify file appears in list
4. Test download
5. Test delete
6. Create a folder
7. Upload file to folder

## Next Steps

- Customize app name and branding
- Set up error tracking (Sentry, etc.)
- Configure analytics
- Set up CI/CD pipeline
- Add additional features

## Support

If you encounter issues:
1. Check Firebase Console logs
2. Check Cloud Functions logs: `firebase functions:log`
3. Check device logs: `npx react-native log-android` or `npx react-native log-ios`

