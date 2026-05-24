import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { registerValidation, loginValidation } from '../validations/auth.validation.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.get('/verify-email', authController.verifyEmail);
router.get('/profile', authenticate, authController.profile);
router.put('/profile', authenticate, authController.updateProfile);

export default router;
