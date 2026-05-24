import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

// Only admin can access user management
router.use(authenticate, authorize('admin'));

router.get('/', userController.getAllUsers);
router.put('/:id/block', userController.blockUser);

export default router;
