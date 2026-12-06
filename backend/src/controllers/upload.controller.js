import crypto from 'node:crypto';

// POST /api/upload/signature - Generate a temporary Cloudinary upload signature
export const getCloudinarySignature = (req, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(500).json({
      message: 'Cloudinary environment variables are not configured on the server.',
    });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = 'dating-app/profiles';

  // Cloudinary requires parameters to be sorted alphabetically before hashing
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${apiSecret}`)
    .digest('hex');

  res.status(200).json({
    timestamp,
    signature,
    cloudName,
    apiKey,
    folder,
  });
};
