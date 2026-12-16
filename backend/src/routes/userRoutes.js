import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  updateProfileImage,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.patch('/profile-image', updateProfileImage);

export default router;
