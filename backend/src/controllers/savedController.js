import ApiError from '../utils/ApiError.js';
import SavedItem from '../models/SavedItem.js';

const ALLOWED_TYPES = [
  'EVENT',
  'SERVICE',
  'VENDOR',
  'VENUE',
  'PACKAGE',
  'INSPIRATION',
  'event',
  'vendor',
  'service',
  'venue',
  'collection',
];

function normalizeItemType(type) {
  const upper = String(type || '').toUpperCase();
  if (upper === 'COLLECTION') return 'INSPIRATION';
  return upper;
}

/**
 * Controller: getSavedItems
 * Route: GET /api/saved
 * Method: GET
 * Description: Lists all saved/bookmarked items belonging to the authenticated user.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: None
 * Query Params: None
 * Response: 200 with saved items array sorted newest first.
 */
export async function getSavedItems(req, res, next) {
  try {
    const items = await SavedItem.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      items,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: toggleSavedItem
 * Route: POST /api/saved/toggle
 * Method: POST
 * Description: Adds an item to the authenticated user's saved list or removes it if already saved.
 * Access: Private (Authenticated)
 * Request Body: itemType, itemId, title, subtitle, category, location, image, path
 * URL Params: None
 * Query Params: None
 * Response: 200 with saved boolean and item object (or null when removed).
 */
export async function toggleSavedItem(req, res, next) {
  try {
    const {
      itemType,
      itemId,
      title = '',
      subtitle = '',
      category = '',
      location = '',
      image = '',
      path = '',
    } = req.body || {};

    if (!ALLOWED_TYPES.includes(itemType)) {
      return next(new ApiError(400, 'Invalid saved item type.'));
    }
    if (!itemId || typeof itemId !== 'string') {
      return next(new ApiError(400, 'Item identifier is required.'));
    }

    const normType = normalizeItemType(itemType);
    const cleanId = itemId.trim();

    const existing = await SavedItem.findOne({
      userId: req.user.id,
      itemType: normType,
      itemId: cleanId,
    });

    if (existing) {
      await existing.deleteOne();
      return res.status(200).json({
        success: true,
        saved: false,
        item: null,
      });
    }

    const resolvedPath =
      path ||
      (normType === 'VENDOR'
        ? `/vendor/${cleanId}`
        : normType === 'VENUE'
        ? `/venues?highlight=${cleanId}`
        : normType === 'PACKAGE'
        ? `/packages/${cleanId}`
        : '/explore');

    const created = await SavedItem.create({
      userId: req.user.id,
      itemType: normType,
      itemId: cleanId,
      title: String(title || cleanId).trim().slice(0, 140),
      subtitle: String(subtitle || [category, location].filter(Boolean).join(' · ')).trim().slice(0, 180),
      image: String(image).trim().slice(0, 400),
      path: String(resolvedPath).trim().slice(0, 240),
    });

    return res.status(200).json({
      success: true,
      saved: true,
      item: created,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: removeSavedItem
 * Route: DELETE /api/saved/:itemType/:itemId
 * Method: DELETE
 * Description: Removes a specific saved item for the authenticated user.
 * Access: Private (Authenticated)
 * Request Body: None
 * URL Params: itemType, itemId
 * Query Params: None
 * Response: 200 with removal confirmation message.
 */
export async function removeSavedItem(req, res, next) {
  try {
    const { itemType, itemId } = req.params;
    if (!ALLOWED_TYPES.includes(itemType)) {
      return next(new ApiError(400, 'Invalid saved item type.'));
    }

    const normType = normalizeItemType(itemType);
    await SavedItem.deleteOne({
      userId: req.user.id,
      itemType: normType,
      itemId: String(itemId).trim(),
    });

    return res.status(200).json({
      success: true,
      message: 'Removed from saved items.',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Controller: syncGuestSavedItems
 * Route: POST /api/saved/sync
 * Method: POST
 * Description: Merges guest browser saved items into the authenticated user's saved collection (up to 40 items).
 * Access: Private (Authenticated)
 * Request Body: items (array of saved item objects)
 * URL Params: None
 * Query Params: None
 * Response: 200 with synchronized saved items array.
 */
export async function syncGuestSavedItems(req, res, next) {
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
      return next(new ApiError(400, 'Expected an array of saved items to sync.'));
    }

    for (const raw of items.slice(0, 40)) {
      if (!raw || !ALLOWED_TYPES.includes(raw.itemType) || !raw.itemId) continue;
      const normType = normalizeItemType(raw.itemType);
      const cleanId = String(raw.itemId).trim();
      await SavedItem.updateOne(
        { userId: req.user.id, itemType: normType, itemId: cleanId },
        {
          $setOnInsert: {
            userId: req.user.id,
            itemType: normType,
            itemId: cleanId,
            title: String(raw.title || cleanId).trim().slice(0, 140),
            subtitle: String(raw.subtitle || raw.category || '').trim().slice(0, 180),
            image: String(raw.image || '').trim().slice(0, 400),
            path: String(raw.path || '/explore').trim().slice(0, 240),
          },
        },
        { upsert: true }
      );
    }

    const synced = await SavedItem.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      items: synced,
    });
  } catch (error) {
    return next(error);
  }
}
