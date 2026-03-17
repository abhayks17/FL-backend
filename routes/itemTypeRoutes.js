import express from "express";
import { addItemType } from "../controllers/itemTypeController.js";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Only Admins can create new item types
router.post("/item-types", authenticate, authorize("admin"), addItemType);

export default router;
