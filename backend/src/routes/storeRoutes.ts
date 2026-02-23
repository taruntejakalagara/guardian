import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadSubscription, checkUsage } from '../middleware/subscription';
import {
  getStores, getStoreProducts, lookupBarcode,
  compareProducts, searchProducts, getCategories,
  addToPantryFromScan,
} from '../controllers/storeController';

const router = Router();

router.use(requireAuth);
router.use(loadSubscription);

// Store directory
router.get('/',                   (req, res, next) => getStores(req, res).catch(next));
router.get('/categories',         (req, res, next) => getCategories(req, res).catch(next));
router.get('/search',             (req, res, next) => searchProducts(req, res).catch(next));
router.get('/compare',            (req, res, next) => compareProducts(req, res).catch(next));

// Store products
router.get('/:storeId/products',  (req, res, next) => getStoreProducts(req, res).catch(next));

// Barcode scanning
router.get('/barcode/:barcode',   checkUsage('barcode_scans'), (req, res, next) => lookupBarcode(req, res).catch(next));

// Add scanned product to pantry + budget
router.post('/scan-to-pantry',    (req, res, next) => addToPantryFromScan(req, res).catch(next));

export default router;
