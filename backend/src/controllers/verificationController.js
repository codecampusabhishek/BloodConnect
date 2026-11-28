const fs = require('fs');
const path = require('path');
const { VerificationRecord, User, DonorProfile, Hospital, AuditLog } = require('../models');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/verifications');
const MAX_PDF_BYTES = 5 * 1024 * 1024;

function sanitizeOriginalPdfName(name) {
  const base = path.basename(String(name || 'document.pdf')).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function stripFileData(record) {
  if (!record) return record;
  const plain = typeof record.toObject === 'function' ? record.toObject() : { ...record };
  delete plain.fileData;
  return plain;
}

exports.stripFileData = stripFileData;

exports.submitVerification = async (req, res, next) => {
  try {
    const { entityType = 'DONOR', documentType, documentUrl, fileData, fileName } = req.body || {};
    const userId = req.user._id || req.user.id;
    let finalDocumentUrl = '';
    let storedOriginalName = '';
    let persistedBase64 = '';

    if (fileData) {
      const raw = String(fileData).trim();
      const match = raw.match(/^(?:data:[^;,]+(?:;[^;,]+)*;base64,|data:;base64,)?([A-Za-z0-9+/=\r\n]+)$/);
      if (!match) {
        return res.status(400).json({
          success: false,
          message: 'Please upload a valid PDF file.'
        });
      }

      const buffer = Buffer.from(match[1].replace(/\s+/g, ''), 'base64');
      if (!buffer.length || buffer.length > MAX_PDF_BYTES) {
        return res.status(400).json({
          success: false,
          message: 'PDF file must be non-empty and under 5 MB.'
        });
      }

      // Verify %PDF- magic header
      if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        return res.status(400).json({
          success: false,
          message: 'Invalid file format. Only real PDF documents are allowed.'
        });
      }

      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      const safeUserId = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
      const storedFileName = `verif_${safeUserId}_${Date.now()}.pdf`;
      const targetPath = path.join(UPLOAD_DIR, storedFileName);
      fs.writeFileSync(targetPath, buffer);

      finalDocumentUrl = `/api/verification/file/${storedFileName}`;
      storedOriginalName = sanitizeOriginalPdfName(fileName);
      persistedBase64 = buffer.toString('base64');
    } else {
      const cleanUrl = String(documentUrl || '').trim();
      if (!cleanUrl || !/^https?:\/\/.+/i.test(cleanUrl)) {
        return res.status(400).json({
          success: false,
          message: 'Please upload a PDF file or provide a valid document URL.'
        });
      }
      finalDocumentUrl = cleanUrl;
    }

    const record = await VerificationRecord.create({
      entityType,
      entityId: userId,
      entityName: req.user.name,
      requestedBy: req.user.email,
      documentType: documentType || 'Government ID / Medical Document',
      documentUrl: finalDocumentUrl,
      documentFileName: storedOriginalName,
      fileData: persistedBase64,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: 'Verification PDF submitted for administrative review.',
      record: stripFileData(record)
    });
  } catch (err) {
    next(err);
  }
};

exports.getVerificationFile = async (req, res, next) => {
  try {
    const safeFileName = path.basename(String(req.params.fileName || ''));
    if (!/^[a-zA-Z0-9._-]+\.pdf$/i.test(safeFileName)) {
      return res.status(400).json({ success: false, message: 'Invalid document file name.' });
    }

    const expectedUrl = `/api/verification/file/${safeFileName}`;
    const record = await VerificationRecord.findOne({ documentUrl: expectedUrl });
    const currentUserId = String(req.user._id || req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (!record || (!isAdmin && String(record.entityId) !== currentUserId)) {
      return res.status(403).json({ success: false, message: 'Access denied for this verification document.' });
    }

    const downloadName = sanitizeOriginalPdfName(record.documentFileName || safeFileName);
    const resolvedPath = path.resolve(UPLOAD_DIR, safeFileName);
    if (resolvedPath.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(resolvedPath)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
      return res.sendFile(resolvedPath);
    }

    if (record.fileData) {
      const pdfBuffer = Buffer.from(String(record.fileData), 'base64');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
      return res.send(pdfBuffer);
    }

    return res.status(404).json({ success: false, message: 'Uploaded PDF file not found.' });
  } catch (err) {
    next(err);
  }
};

exports.getVerificationQueue = async (req, res, next) => {
  try {
    const queue = await VerificationRecord.find({});
    res.json({
      success: true,
      queue: queue
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(stripFileData)
    });
  } catch (err) {
    next(err);
  }
};

exports.reviewVerification = async (req, res, next) => {
  try {
    const { status, reviewNotes } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED.' });
    }

    const record = await VerificationRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Verification record not found.' });
    }

    record.status = status;
    record.reviewNotes = reviewNotes || '';
    record.reviewedBy = req.user.name;
    record.reviewedAt = new Date().toISOString();
    await record.save();

    // If approved, update entity
    if (status === 'APPROVED') {
      const user = await User.findById(record.entityId);
      if (user) {
        user.isVerified = true;
        await user.save();
      }
      if (record.entityType === 'DONOR') {
        const donor = await DonorProfile.findOne({ userId: record.entityId });
        if (donor) {
          donor.isVerified = true;
          await donor.save();
        }
      } else if (record.entityType === 'HOSPITAL') {
        const hospital = await Hospital.findById(record.entityId);
        if (hospital) {
          hospital.isVerified = true;
          await hospital.save();
        }
      }
    }

    // Audit log
    await AuditLog.create({
      action: `VERIFICATION_${status}`,
      performedBy: req.user._id || req.user.id,
      performedByName: req.user.name,
      targetEntity: record.entityType,
      entityId: record.entityId,
      details: { recordId: record._id || record.id, notes: reviewNotes },
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Verification ${status.toLowerCase()} successfully.`,
      record
    });
  } catch (err) {
    next(err);
  }
};
