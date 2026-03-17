import ItemType from "../models/ItemType.js";

export const addItemType = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        error: "Item type name required"
      });
    }

    const existing = await ItemType.findOne({ name });

    if (existing) {
      return res.status(400).json({
        error: "Item type already exists"
      });
    }

    const itemType = new ItemType({
      name,
      description
    });

    await itemType.save();

    res.status(201).json({
      message: "Item type created",
      itemType
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
