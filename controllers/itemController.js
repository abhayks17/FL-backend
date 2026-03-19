import Item from "../models/Item.js";
import ItemType from "../models/ItemType.js";

export const getItemTypes = async (req, res) => {
  try {
    const itemTypes = await ItemType.find().sort({ name: 1 });

    res.json(itemTypes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
export const getItems = async (req, res) => {
  try {
    const { itemType } = req.query;

    const filter = {};
    if (itemType) {
      filter.itemType = itemType;
    }

    const items = await Item.find(filter)
      .populate("itemType", "name")
      .sort({ name: 1 });

    res.json(items);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};




export const getItemByTag = async (req, res) => {
  try {
    const { tagId } = req.params;

    const item = await Item.findOne({ TagId: { $regex: new RegExp(`^${tagId}$`, "i") } })
      .populate("itemType", "name");

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(item);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, TagId, itemType, uom, totalQuantity } = req.body;

    const updatedItem = await Item.findByIdAndUpdate(
      id,
      { name, TagId, itemType, uom, totalQuantity },
      { new: true, runValidators: true }
    ).populate("itemType", "name");

    if (!updatedItem) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedItem = await Item.findByIdAndDelete(id);

    if (!deletedItem) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json({ message: "Item deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};