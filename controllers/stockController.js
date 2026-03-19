import Item from '../models/Item.js';
import StockLog from '../models/StockLog.js';
import ItemType from "../models/ItemType.js";

// Add Stock



export const addStock = async (req, res) => {
  try {
    const { tagId, itemTypeId, quantity, name, uom } = req.body;

    if (!tagId || !itemTypeId || !quantity || quantity <= 0) {
      return res.status(400).json({
        error: "tagId, itemTypeId, uom and positive quantity required"
      });
    }

    // Check item type
    const itemType = await ItemType.findById(itemTypeId);

    if (!itemType) {
      return res.status(404).json({
        error: "Item type not found"
      });
    }

    // Check item using tag
    let item = await Item.findOne({ TagId: tagId });

    // If item doesn't exist → create it
    if (!item) {
      item = new Item({
        TagId: tagId,
        name: name || "Unnamed Item", // Fallback if name is somehow missing
        itemType: itemTypeId,
        uom: uom || 'Unit',
        totalQuantity: 0
      });

      await item.save();
    }

    // Add quantity
    item.totalQuantity += quantity;
    await item.save();

    // Log action
    const log = new StockLog({
      item: item._id,
      user: req.user.id,
      action: "add",
      quantity
    });

    await log.save();

    res.json({
      message: "Stock added successfully",
      item,
      log
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
// Take Stock

export const takeStock = async (req, res) => {
  try {
    const { tagId, quantity } = req.body;

    if (!tagId || !quantity || quantity <= 0) {
      return res.status(400).json({
        error: "Tag ID and positive quantity required"
      });
    }

    const item = await Item.findOne({ TagId: tagId });

    if (!item) {
      return res.status(404).json({
        error: "Item not found"
      });
    }

    if (item.totalQuantity < quantity) {
      return res.status(400).json({
        error: "Insufficient stock"
      });
    }

    item.totalQuantity -= quantity;
    await item.save();

    const log = new StockLog({
      item: item._id,
      user: req.user.id,
      action: "take",
      quantity
    });

    await log.save();

    res.json({
      message: "Stock removed successfully",
      item,
      log
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Stock Logs
export const getStockLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;

    const skip = (page - 1) * limit;

    const totalLogs = await StockLog.countDocuments();

    const logs = await StockLog.find()
      .populate("item")
      .populate("user", "username role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      page,
      totalPages: Math.ceil(totalLogs / limit),
      totalLogs,
      logs
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};