import ExcelJS from 'exceljs';
import StockLog from '../models/StockLog.js';
import Item from '../models/Item.js';

// Generate Range Report (Aggregated)
export const getDailyReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query; 
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "Start date and End date are required" });
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // Get all logs for the range
    const logs = await StockLog.find({
      date: { $gte: start, $lte: end }
    }).populate('item');

    // Get all logs AFTER the range to calculate historical stock from current stock
    const futureLogs = await StockLog.find({
      date: { $gt: end }
    });

    // Aggregate by item
    const itemMap = new Map();

    const allItems = await Item.find();
    allItems.forEach(item => {
      itemMap.set(item._id.toString(), {
        tagId: item.TagId || "N/A",
        description: item.name || "Deleted Item",
        added: 0,
        taken: 0,
        currentStock: item.totalQuantity || 0
      });
    });

    // Calculate delta from future logs to get historical stock at 'end'
    futureLogs.forEach(log => {
      const itemId = log.item.toString();
      const stats = itemMap.get(itemId);
      if (stats) {
        if (log.action === 'add') stats.currentStock -= log.quantity;
        if (log.action === 'take') stats.currentStock += log.quantity;
      }
    });

    logs.forEach(log => {
      // Safety check for null item (if item was deleted but log remains)
      const itemId = log.item?._id?.toString() || log.item?.toString();
      if (!itemId) return;

      const stats = itemMap.get(itemId);
      if (stats) {
        if (log.action === 'add') stats.added += log.quantity;
        if (log.action === 'take') stats.taken += log.quantity;
      }
    });

    const reportData = Array.from(itemMap.values()).filter(item => item.added > 0 || item.taken > 0);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Stock Report');

    worksheet.columns = [
      { header: 'Tag ID', key: 'tagId', width: 15 },
      { header: 'Items Description', key: 'description', width: 30 },
      { header: 'Total Added', key: 'added', width: 15 },
      { header: 'Total Taken', key: 'taken', width: 15 },
      { header: 'Total Left', key: 'currentStock', width: 15 },
    ];

    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF990000' }
    };
    worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

    reportData.forEach(item => worksheet.addRow(item));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Stock_Report_${startDate}_to_${endDate}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Generate Full Activity Report for Range
export const getActivityReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "Start date and End date are required" });
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const logs = await StockLog.find({
      date: { $gte: start, $lte: end }
    }).populate('item').populate('user', 'username');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Activity Report');

    worksheet.columns = [
      { header: 'Date/Time', key: 'dateTime', width: 25 },
      { header: 'Tag ID', key: 'tagId', width: 15 },
      { header: 'Item Name', key: 'itemName', width: 25 },
      { header: 'Action', key: 'action', width: 10 },
      { header: 'Quantity', key: 'quantity', width: 10 },
      { header: 'User', key: 'user', width: 15 },
    ];

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF990000' }
    };
    worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

    logs.forEach(log => {
      worksheet.addRow({
        dateTime: log.date.toLocaleString(),
        tagId: log.item?.TagId || "Deleted",
        itemName: log.item?.name || "Deleted Item",
        action: log.action.toUpperCase(),
        quantity: log.quantity,
        user: log.user?.username || "Unknown"
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Activity_Report_${startDate}_to_${endDate}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
