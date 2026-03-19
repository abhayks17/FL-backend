import express from "express";
import { getItems, getItemByTag, getItemTypes, updateItem, deleteItem } from "../controllers/itemController.js";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/items", authenticate, authorize("admin", "worker"), getItems);
router.get("/item-types", authenticate, authorize("admin", "worker"), getItemTypes);
router.get("/items/tag/:tagId", authenticate, authorize("admin", "worker"), getItemByTag);
router.put("/items/:id", authenticate, authorize("admin"), updateItem);
router.delete("/items/:id", authenticate, authorize("admin"), deleteItem);

export default router;
