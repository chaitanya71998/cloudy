# Quick Start Guide

## Installation

```bash
# Install dependencies
npm install
cd functions && npm install && cd ..
```

## Configuration Checklist

- [ ] Firebase project created
- [ ] Authentication enabled (Email + Google)
- [ ] Firestore database created
- [ ] `google-services.json` added to `android/app/`
- [ ] `GoogleService-Info.plist` added to `ios/`
- [ ] AWS S3 bucket created
- [ ] AWS IAM user created with S3 permissions
- [ ] Firebase Functions configured with AWS credentials
- [ ] Google Sign-In Web Client ID added to `src/services/auth.ts`
- [ ] Firestore rules deployed
- [ ] Cloud Functions deployed

## Quick Commands

```bash
# Run on iOS
npm run ios

# Run on Android
npm run android

# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Cloud Functions
cd functions && npm run deploy && cd ..

# View Cloud Functions logs
firebase functions:log
```

## First Time Setup

1. Follow the detailed setup in `SETUP.md`
2. Configure Firebase Functions:
   ```bash
   cd functions
   firebase functions:config:set aws.access_key_id="YOUR_KEY"
   firebase functions:config:set aws.secret_access_key="YOUR_SECRET"
   firebase functions:config:set aws.region="YOUR_REGION"
   firebase functions:config:set aws.bucket_name="YOUR_BUCKET"
   cd ..
   ```
3. Deploy everything:
   ```bash
   firebase deploy
   ```

## Testing the App

1. Launch the app
2. Create an account or sign in
3. Upload a test file
4. Verify file appears in list
5. Test download
6. Test delete
7. Create a folder
8. Upload file to folder

## Common Issues

**"Firebase not initialized"**
- Check configuration files are in place
- Rebuild the app

**"Upload failed"**
- Check AWS credentials
- Verify bucket permissions
- Check storage quota

**"Google Sign-In not working"**
- Verify Web Client ID
- Check package name matches Firebase config

