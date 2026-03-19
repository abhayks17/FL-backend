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

    // Robust date parsing to avoid timezone shifts
    const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
    const [eYear, eMonth, eDay] = endDate.split('-').map(Number);

    const start = new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0);
    const end = new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999);

    // Generate array of dates in the range
    const dateArray = [];
    let dt = new Date(start);
    while (dt <= end) {
      dateArray.push(new Date(dt));
      dt.setDate(dt.getDate() + 1);
    }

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

    const getDateKey = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const allItems = await Item.find().sort({ TagId: 1 });
    allItems.forEach(item => {
      const stats = {
        tagId: item.TagId || "N/A",
        description: item.name || "Deleted Item",
        uom: item.uom || "Unit",
        dailyTaken: {}, // key: YYYY-MM-DD, value: quantity
        totalTaken: 0,
        currentStock: item.totalQuantity || 0
      };
      // Initialize dailyTaken with 0 for all dates in range
      dateArray.forEach(d => {
        const dateKey = getDateKey(d);
        stats.dailyTaken[dateKey] = 0;
      });
      itemMap.set(item._id.toString(), stats);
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
      const itemId = log.item?._id?.toString() || log.item?.toString();
      if (!itemId) return;

      const stats = itemMap.get(itemId);
      if (stats) {
        if (log.action === 'take') {
          const dateStr = getDateKey(log.date);
          stats.dailyTaken[dateStr] = (stats.dailyTaken[dateStr] || 0) + log.quantity;
          stats.totalTaken += log.quantity;
        }
      }
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Stock Report');

    // Define columns
    const columns = [
      { header: 'Tag ID', key: 'tagId', width: 15 },
      { header: 'Items Description', key: 'description', width: 35 },
      { header: 'UoM', key: 'uom', width: 10 },
    ];

    // Add columns for each day
    dateArray.forEach(d => {
      const dateKey = getDateKey(d);
      const headerStr = d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'short' });
      columns.push({ header: headerStr, key: dateKey, width: 18 });
    });

    columns.push({ header: 'Total Taken', key: 'totalTaken', width: 15 });
    columns.push({ header: 'Total Left', key: 'currentStock', width: 15 });

    worksheet.columns = columns;

    // Style header
    const headerRow = worksheet.getRow(1);
    headerRow.font = { color: { argb: 'FFFFFFFF' }, bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF990000' }
    };
    headerRow.alignment = { horizontal: 'center' };

    // Add data rows
    itemMap.forEach((stats) => {
      const rowData = {
        tagId: stats.tagId,
        description: stats.description,
        uom: stats.uom,
        totalTaken: stats.totalTaken,
        currentStock: stats.currentStock
      };
      // Spread the daily values
      Object.entries(stats.dailyTaken).forEach(([dateKey, qty]) => {
        rowData[dateKey] = qty;
      });
      worksheet.addRow(rowData);
    });

    // Add some styling to data cells
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      if (rowNumber > 1) {
        row.alignment = { horizontal: 'center' };
        row.getCell(2).alignment = { horizontal: 'left' }; // Description left aligned
      }
    });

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
