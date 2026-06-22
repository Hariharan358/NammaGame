import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

let storage;
let isConfigured = false;

// Check if credentials are set
const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

if (
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_CLOUD_NAME !== 'your_cloud_name' &&
  CLOUDINARY_API_KEY && CLOUDINARY_API_KEY !== 'your_api_key' &&
  CLOUDINARY_API_SECRET && CLOUDINARY_API_SECRET !== 'your_api_secret'
) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET
  });

  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: 'nammaoorugame',
      allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
      transformation: [{ width: 500, height: 500, crop: 'limit' }]
    }
  });
  
  isConfigured = true;
  console.log('☁️ Cloudinary configured successfully.');
} else {
  console.warn('⚠️ Cloudinary not configured. Using local memory/base64 uploads.');
  // In fallback, we'll store files in memory and upload as base64 representation
  storage = multer.memoryStorage();
}

const parser = multer({ storage: storage });

// Upload handler that handles both configured Cloudinary and base64 fallback
export const handleUpload = (fieldName) => {
  const upload = parser.single(fieldName);
  
  return (req, res, next) => {
    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: 'Image upload failed: ' + err.message });
      }

      if (!req.file) {
        // No file uploaded
        req.uploadedFileUrl = '';
        return next();
      }

      if (isConfigured) {
        // Cloudinary puts URL in path or secure_url
        req.uploadedFileUrl = req.file.path || req.file.secure_url;
        next();
      } else {
        // Fallback: Convert memory buffer to data URI
        const mimeType = req.file.mimetype;
        const base64Data = req.file.buffer.toString('base64');
        req.uploadedFileUrl = `data:${mimeType};base64,${base64Data}`;
        next();
      }
    });
  };
};
