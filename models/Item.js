import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  itemType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ItemType',
    required: true,
  },
  name: {
    type: String,
    trim: true,
    required: true,
  },
  totalQuantity: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },
  TagId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  uom: {
    type: String,
    trim: true,
    default: 'Unit',
  },
}, {
  timestamps: true,
});

const Item = mongoose.model('Item', itemSchema);
export default Item;
