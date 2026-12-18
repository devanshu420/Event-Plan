import { Router } from 'express';
import {
  deleteMediaAsset,
  listMyMedia,
  prepareMediaUpload,
  registerUploadedMedia,
  uploadMediaDirect,
} from '../controllers/mediaController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/my', listMyMedia);
router.post('/prepare', prepareMediaUpload);
router.post('/register', registerUploadedMedia);
router.post('/upload', uploadMediaDirect);
router.delete('/:fileId', deleteMediaAsset);

export default router;
