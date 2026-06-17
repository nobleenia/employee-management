const express = require('express');
const router = express.Router();
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const Document = require('../models/Document');
const Employee = require('../models/Employee');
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
    params: async (req, file) => ({
      folder: 'employee_documents',
      resource_type: 'auto',
      public_id: `${Date.now()}-${path.parse(file.originalname).name.replace(/[^a-zA-Z0-9_-]/g, '-')}`
    })
  });

  uploadMiddleware = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }
  }).single('document');
}

router.post('/upload', authenticate, (req, res, next) => {
  if (!uploadMiddleware) {
    return res.status(503).json({ message: 'Document uploads are not configured' });
  }
  return uploadMiddleware(req, res, next);
}, async (req, res) => {
  try {
    const { employeeId, name } = req.body;

    if (!employeeId || !name) {
      return res.status(400).json({ message: 'Employee and document name are required' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Document file is required' });
    }

    const employee = await Employee.findOne({
      _id: employeeId,
      organizationId: req.user.organizationId
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found in this organization' });
    }

    const document = await Document.create({
      employeeId,
      name,
      fileUrl: req.file.path || req.file.secure_url,
      organizationId: req.user.organizationId
    });

    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ message: 'Error uploading document', error: error.message });
  }
});

router.get('/:employeeId', authenticate, async (req, res) => {
  try {
    const employee = await Employee.findOne({
      _id: req.params.employeeId,
      organizationId: req.user.organizationId
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found in this organization' });
    }

    const documents = await Document.find({
      employeeId: req.params.employeeId,
      organizationId: req.user.organizationId
    }).sort({ createdAt: -1 });

    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching documents', error: error.message });
  }
});

module.exports = router;