import express from 'express';
const router = express.Router();
import { login ,addUser,addDepartment} from '../controllers/authController.js';

router.post('/login', login);
router.post('/add-user', addUser);
router.post('/add-department', addDepartment);
export default router;
