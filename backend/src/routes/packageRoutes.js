import { Router } from 'express';
import {
  computeCustomPackageEstimate,
  createPackage,
  getPackageById,
  listPackages,
  updatePackage,
} from '../controllers/packageController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', listPackages);
router.post('/custom-estimate', computeCustomPackageEstimate);
router.get('/:idOrSlug', getPackageById);

router.post('/', protect, authorize('ADMIN'), createPackage);
router.patch('/:id', protect, authorize('ADMIN'), updatePackage);

export default router;
