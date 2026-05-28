const express = require('express');
const router = express.Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const Document = require('../models/Document');
const authenticate = require('../middleware/auth');
const path = require('path');

const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

let uploadMiddleware = null;

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });

  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: 'employee_documents',
      format: async (req, file) => path.extname(file.originalname).slice(1),
      public_id: (req, file) => Date.now() + '-' + file.originalname.split('.')[0]
    },
  });
  uploadMiddleware = multer({ storage }).single('document');
}

router.post('/upload', authenticate, (req, res, next) => {
  if (!uploadMiddleware) {
    return res.status(503).json({ message: 'Document uploads are not configured' });
  }
  return uploadMiddleware(req, res, next);
}, async (req, res) => {
  try {
    const { employeeId, name } = req.body;
    const document = await Document.create({
      employeeId,
      name,
      fileUrl: req.file.path, // Cloudinary URL
      organizationId: req.user.organizationId
    });
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ message: 'Error uploading document', error: error.message });
  }
});

router.get('/:employeeId', authenticate, async (req, res) => {
  try {
    const documents = await Document.find({ 
      employeeId: req.params.employeeId,
      organizationId: req.user.organizationId 
    });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching documents' });
  }
});

module.exports = router;
