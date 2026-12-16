import { Router } from 'express';
import {
  createMenu,
  createVenue,
  getPublicSiteContent,
  getVenueById,
  listMenus,
  listPublicMedia,
  listPublicServices,
  listVenues,
  updateVenue,
} from '../controllers/catalogController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/venues', listVenues);
router.get('/venues/:idOrSlug', getVenueById);
router.post('/venues', protect, authorize('ADMIN'), createVenue);
router.patch('/venues/:id', protect, authorize('ADMIN'), updateVenue);

router.get('/menus', listMenus);
router.post('/menus', protect, authorize('ADMIN'), createMenu);

router.get('/services', listPublicServices);
router.get('/media', listPublicMedia);
router.get('/site-content', getPublicSiteContent);

export default router;
