import { Router } from 'express';
import {
  getDynamicHomepage,
  getVendorsByWeddingFunction,
  listCategoryHierarchy,
  listCollections,
  listLocations,
  listWeddingFunctions,
} from '../controllers/marketplaceController.js';

const router = Router();

router.get('/homepage', getDynamicHomepage);
router.get('/vendor-categories', listCategoryHierarchy);
router.get('/wedding-functions', listWeddingFunctions);
router.get('/wedding-functions/:slug/vendors', getVendorsByWeddingFunction);
router.get('/locations', listLocations);
router.get('/collections', listCollections);

export default router;
