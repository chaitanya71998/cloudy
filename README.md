# Cloudy - Personal Cloud File Storage App

A full-stack mobile application (iOS & Android) for secure cloud file storage with Firebase authentication and AWS S3 backend.

## Features

- 🔐 **Secure Authentication**: Email/Password and Google Sign-In
- 📁 **File Management**: Upload, view, download, and delete files
- 📂 **Folder Organization**: Create and organize files in folders
- 📊 **Storage Tracking**: Monitor storage usage with visual progress
- 🎨 **Modern UI**: Dark theme with green accents
- ☁️ **Cloud Storage**: AWS S3 integration with signed URLs
- 🔒 **Security**: Firestore security rules and authenticated requests

## Tech Stack

### Frontend
- React Native 0.72.6
- React Navigation
- Firebase Authentication
- Firebase Firestore
- AWS S3 SDK
- React Native Image Picker
- React Native Document Picker

### Backend
- Firebase Cloud Functions
- AWS S3 (file storage)
- Firestore (metadata storage)

## Project Structure

```
cloudy/
├── src/
│   ├── components/       # Reusable UI components
│   ├── screens/          # App screens
│   ├── services/         # API and service layers
│   ├── theme/            # Theme configuration
│   └── utils/            # Utility functions
├── functions/            # Firebase Cloud Functions
├── firestore.rules       # Firestore security rules
└── firebase.json         # Firebase configuration
```

## Setup Instructions

### Prerequisites

- Node.js 16+
- React Native development environment
- Firebase project
- AWS account with S3 bucket

### 1. Install Dependencies

```bash
npm install
cd functions && npm install && cd ..
```

### 2. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password and Google)
3. Create a Firestore database
4. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
5. Place them in `android/app/` and `ios/` respectively

### 3. AWS S3 Setup

1. Create an S3 bucket
2. Create an IAM user with S3 permissions
3. Note down:
   - Access Key ID
   - Secret Access Key
   - Region
   - Bucket Name

### 4. Configure Firebase Functions

```bash
cd functions
firebase functions:config:set aws.access_key_id="YOUR_ACCESS_KEY"
firebase functions:config:set aws.secret_access_key="YOUR_SECRET_KEY"
firebase functions:config:set aws.region="YOUR_REGION"
firebase functions:config:set aws.bucket_name="YOUR_BUCKET_NAME"
cd ..
```

### 5. Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### 6. Deploy Cloud Functions

```bash
cd functions
npm run deploy
cd ..
```

### 7. Configure Google Sign-In

1. In Firebase Console, enable Google Sign-In
2. Get your Web Client ID from Google Cloud Console
3. Update `src/services/auth.ts` with your Web Client ID

### 8. Run the App

#### iOS
```bash
npm run ios
```

#### Android
```bash
npm run android
```

## Environment Configuration

### Android Setup

1. Add to `android/app/build.gradle`:
```gradle
apply plugin: 'com.google.gms.google-services'
```

2. Add to `android/build.gradle`:
```gradle
dependencies {
    classpath 'com.google.gms:google-services:4.3.15'
}
```

### iOS Setup

1. Install pods:
```bash
cd ios && pod install && cd ..
```

2. Configure Google Sign-In in Xcode

## Database Structure

### Users Collection
```javascript
{
  name: string,
  email: string,
  plan: "free",
  totalStorage: number, // bytes
  usedStorage: number,  // bytes
  createdAt: number
}
```

### Files Collection
```javascript
{
  userId: string,
  fileName: string,
  fileType: string,
  fileSize: number,
  folderId: string | null,
  s3Key: string,
  createdAt: number
}
```

### Folders Collection
```javascript
{
  userId: string,
  name: string,
  parentFolderId: string | null,
  createdAt: number
}
```

## Security

- All Firestore operations are protected by security rules
- Users can only access their own files and folders
- S3 bucket is private, access via signed URLs only
- All Cloud Functions verify authentication tokens

## Theme

- **Primary Color**: Deep Green (#16A34A)
- **Background**: Black/Dark Gray
- **Text**: White and light gray
- **Accent**: Light green for success, red for delete

## Features in Detail

### File Upload Flow
1. User selects file
2. App requests signed upload URL from Cloud Function
3. File uploaded directly to AWS S3
4. Metadata saved to Firestore
5. User storage updated

### File Download Flow
1. User requests file download
2. App requests signed download URL from Cloud Function
3. File downloaded from S3
4. Saved to device storage

## Troubleshooting

### Common Issues

1. **Firebase not initialized**: Ensure `google-services.json` and `GoogleService-Info.plist` are in place
2. **AWS S3 errors**: Verify IAM permissions and bucket configuration
3. **Upload failures**: Check file size limits and storage quotas
4. **Authentication errors**: Verify Firebase Auth is enabled

## Future Enhancements

- File sharing
- File versioning
- Advanced search
- File preview for more types
- Offline support
- Multiple storage plans

## License

MIT

## Support

For issues and questions, please open an issue on the repository.

