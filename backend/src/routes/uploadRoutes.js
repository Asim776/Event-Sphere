import { Router } from 'express';
import { uploadImage, handleImageUpload, handleUploadError } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Upload image route (requires authentication)
router.post('/image', requireAuth, uploadImage, handleImageUpload);

// Error handling for upload routes
router.use(handleUploadError);

export default router;
