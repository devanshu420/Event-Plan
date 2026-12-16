import { Router } from 'express';
import {
  getSavedItems,
  toggleSavedItem,
  removeSavedItem,
  syncGuestSavedItems,
} from '../controllers/savedController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', getSavedItems);
router.post('/toggle', toggleSavedItem);
router.post('/sync', syncGuestSavedItems);
router.delete('/:itemType/:itemId', removeSavedItem);

export default router;
