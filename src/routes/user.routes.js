import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { createUserValidation, updateUserValidation } from '../validations/user.validation.js';

const router = Router();

// Only admin can access user management
router.use(authenticate, authorize('admin'));

router.get('/', userController.getAllUsers);
router.post('/', createUserValidation, userController.createUser);
router.put('/:id', updateUserValidation, userController.updateUser);
router.delete('/:id', userController.deleteUser);
router.put('/:id/block', userController.blockUser);

export default router;
