import { Router } from 'express';
import * as roomController from '../controllers/room.controller.js';
import { roomValidation } from '../validations/room.validation.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { uploadRoomMedia } from '../middlewares/upload.js';

const router = Router();

router.get('/', roomController.getAllRooms);
router.get('/:id', roomController.getRoomById);

// Admin & Staff routes
router.post('/', authenticate, authorize('admin', 'staff'), uploadRoomMedia, roomValidation, roomController.createRoom);
router.put('/:id', authenticate, authorize('admin', 'staff'), uploadRoomMedia, roomValidation, roomController.updateRoom);
router.delete('/:id', authenticate, authorize('admin', 'staff'), roomController.deleteRoom);

export default router;
