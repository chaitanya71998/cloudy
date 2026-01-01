const functions = require('firebase-functions');
const admin = require('firebase-admin');
const AWS = require('aws-sdk');

admin.initializeApp();

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: functions.config().aws.access_key_id,
  secretAccessKey: functions.config().aws.secret_access_key,
  region: functions.config().aws.region,
});

const BUCKET_NAME = functions.config().aws.bucket_name;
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

  // Generate S3 key
  const timestamp = Date.now();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const s3Key = `users/${userId}/${folderId || 'root'}/${timestamp}_${sanitizedFileName}`;

  // Generate presigned URL for upload
  const params = {
    Bucket: BUCKET_NAME,
    Key: s3Key,
    ContentType: fileType,
    Expires: SIGNED_URL_EXPIRATION,
  };

  try {
    const uploadUrl = s3.getSignedUrl('putObject', params);

    return {
      uploadUrl,
      s3Key,
    };
  } catch (error) {
    console.error('Error generating upload URL:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to generate upload URL',
    );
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

  // Generate presigned URL for download
  const params = {
    Bucket: BUCKET_NAME,
    Key: s3Key,
    Expires: SIGNED_URL_EXPIRATION,
  };

  try {
    const downloadUrl = s3.getSignedUrl('getObject', params);

    return {
      downloadUrl,
    };
  } catch (error) {
    console.error('Error generating download URL:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to generate download URL',
    );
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

  // Delete from S3
  try {
    await s3
      .deleteObject({
        Bucket: BUCKET_NAME,
        Key: s3Key,
      })
      .promise();

    // Update user storage
    const userDoc = await admin.firestore().collection('users').doc(userId).get();
    if (userDoc.exists) {
      const userData = userDoc.data();
      const newUsedStorage = Math.max(0, (userData.usedStorage || 0) - fileSize);
      await admin
        .firestore()
        .collection('users')
        .doc(userId)
        .update({usedStorage: newUsedStorage});
    }

    return {success: true};
  } catch (error) {
    console.error('Error deleting file:', error);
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

