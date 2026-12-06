const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// Use Firebase / Google Cloud Storage via the Admin SDK
// Optionally set a bucket name in functions config as `gcp.bucket_name`.
const BUCKET_NAME = (functions.config() && functions.config().gcp && functions.config().gcp.bucket_name) || null;
const getBucket = () => (BUCKET_NAME ? admin.storage().bucket(BUCKET_NAME) : admin.storage().bucket());
const SIGNED_URL_EXPIRATION = 3600; // 1 hour

/**
 * Get signed URL for file upload
 */
exports.getUploadUrl = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated',
    );
  }

  const {fileName, fileType, fileSize, folderId} = data;
  const userId = context.auth.uid;

  // Validate input
  if (!fileName || !fileType || !fileSize) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields',
    );
  }

  // Check storage limits
  const userDoc = await admin.firestore().collection('users').doc(userId).get();
  if (!userDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'User not found');
  }

  const userData = userDoc.data();
  const totalStorage = userData.totalStorage || 5 * 1024 * 1024 * 1024; // 5GB default
  const usedStorage = userData.usedStorage || 0;

  if (usedStorage + fileSize > totalStorage) {
    throw new functions.https.HttpsError(
      'resource-exhausted',
      'Storage limit exceeded',
    );
  }

  // Generate storage path (kept in Firestore as `s3Key` for compatibility)
  const timestamp = Date.now();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const s3Key = `users/${userId}/${folderId || 'root'}/${timestamp}_${sanitizedFileName}`;

  // Generate signed URL for upload using Google Cloud Storage (v4 signed URL)
  try {
    const bucket = getBucket();
    const fileRef = bucket.file(s3Key);
    const expires = Date.now() + SIGNED_URL_EXPIRATION * 1000;
    const options = {
      version: 'v4',
      action: 'write',
      expires,
      contentType: fileType,
    };

    const [uploadUrl] = await fileRef.getSignedUrl(options);

    return {
      uploadUrl,
      s3Key,
    };
  } catch (error) {
    console.error('Error generating upload URL (GCS):', error);
    throw new functions.https.HttpsError('internal', 'Failed to generate upload URL');
  }
});

/**
 * Get signed URL for file download
 */
exports.getDownloadUrl = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated',
    );
  }

  const {s3Key} = data;
  const userId = context.auth.uid;

  // Validate input
  if (!s3Key) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing s3Key',
    );
  }

  // Verify file belongs to user
  const filesSnapshot = await admin
    .firestore()
    .collection('files')
    .where('userId', '==', userId)
    .where('s3Key', '==', s3Key)
    .limit(1)
    .get();

  if (filesSnapshot.empty) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'File not found or access denied',
    );
  }

  // Generate signed URL for download using Google Cloud Storage
  try {
    const bucket = getBucket();
    const fileRef = bucket.file(s3Key);
    const expires = Date.now() + SIGNED_URL_EXPIRATION * 1000;
    const options = {
      version: 'v4',
      action: 'read',
      expires,
    };
    const [downloadUrl] = await fileRef.getSignedUrl(options);

    return {downloadUrl};
  } catch (error) {
    console.error('Error generating download URL (GCS):', error);
    throw new functions.https.HttpsError('internal', 'Failed to generate download URL');
  }
});

/**
 * Delete file from S3
 */
exports.deleteFile = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated',
    );
  }

  const {s3Key} = data;
  const userId = context.auth.uid;

  // Validate input
  if (!s3Key) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing s3Key',
    );
  }

  // Verify file belongs to user
  const filesSnapshot = await admin
    .firestore()
    .collection('files')
    .where('userId', '==', userId)
    .where('s3Key', '==', s3Key)
    .limit(1)
    .get();

  if (filesSnapshot.empty) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'File not found or access denied',
    );
  }

  const fileData = filesSnapshot.docs[0].data();
  const fileSize = fileData.fileSize || 0;

  // Delete from Google Cloud Storage
  try {
    const bucket = getBucket();
    const fileRef = bucket.file(s3Key);
    await fileRef.delete();

    // Update user storage
    const userDoc = await admin.firestore().collection('users').doc(userId).get();
    if (userDoc.exists) {
      const userData = userDoc.data();
      const newUsedStorage = Math.max(0, (userData.usedStorage || 0) - fileSize);
      await admin.firestore().collection('users').doc(userId).update({usedStorage: newUsedStorage});
    }

    return {success: true};
  } catch (error) {
    console.error('Error deleting file (GCS):', error);
    throw new functions.https.HttpsError('internal', 'Failed to delete file');
  }
});

/**
 * Update user storage when file is created
 */
exports.onFileCreated = functions.firestore
  .document('files/{fileId}')
  .onCreate(async (snap, context) => {
    const fileData = snap.data();
    const userId = fileData.userId;
    const fileSize = fileData.fileSize || 0;

    if (!userId || !fileSize) {
      return null;
    }

    const userRef = admin.firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      const userData = userDoc.data();
      const currentUsedStorage = userData.usedStorage || 0;
      const newUsedStorage = currentUsedStorage + fileSize;

      await userRef.update({usedStorage: newUsedStorage});
    }

    return null;
  });

/**
 * Update user storage when file is deleted
 */
exports.onFileDeleted = functions.firestore
  .document('files/{fileId}')
  .onDelete(async (snap, context) => {
    const fileData = snap.data();
    const userId = fileData.userId;
    const fileSize = fileData.fileSize || 0;

    if (!userId || !fileSize) {
      return null;
    }

    const userRef = admin.firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      const userData = userDoc.data();
      const currentUsedStorage = userData.usedStorage || 0;
      const newUsedStorage = Math.max(0, currentUsedStorage - fileSize);

      await userRef.update({usedStorage: newUsedStorage});
    }

    return null;
  });

