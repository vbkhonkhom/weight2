// ===============================================
// Data Management & Storage Functions
// ===============================================

/**
 * Get statistics about sheet usage
 */
function getSheetStats() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheets = ss.getSheets();
    const maxCells = 10000000; // Google Sheets limit: 10 million cells
    
    let totalCells = 0;
    const sheetStats = [];
    
    sheets.forEach(sheet => {
      const rowCount = sheet.getMaxRows();
      const columnCount = sheet.getMaxColumns();
      const cellCount = rowCount * columnCount;
      totalCells += cellCount;
      
      sheetStats.push({
        name: sheet.getName(),
        rowCount: rowCount,
        columnCount: columnCount,
        cellCount: cellCount,
        percentFull: (cellCount / maxCells) * 100
      });
    });
    
    return {
      sheets: sheetStats,
      totalCells: totalCells,
      maxCells: maxCells,
      warningThreshold: (totalCells / maxCells) > 0.8 // Warning at 80%
    };
  } catch (error) {
    throw new Error('ไม่สามารถดึงสถิติ Sheet ได้: ' + error.message);
  }
}

/**
 * Archive old data to a separate sheet
 */
function archiveOldData(options) {
  const beforeDate = options.beforeDate ? new Date(options.beforeDate) : null;
  const sheetNames = options.sheetNames || ['TestResults', 'BodyMeasurements'];
  
  if (!beforeDate) {
    throw new Error('กรุณาระบุวันที่สำหรับ archive');
  }
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let totalArchived = 0;
  
  // Create archive sheet if not exists
  const archiveSheetName = 'Archive_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy_MM');
  let archiveSheet = ss.getSheetByName(archiveSheetName);
  
  if (!archiveSheet) {
    archiveSheet = ss.insertSheet(archiveSheetName);
    archiveSheet.appendRow(['Archived Date', 'Source Sheet', 'Original Row Data']);
  }
  
  sheetNames.forEach(sheetName => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find date column (usually 'timestamp' or 'recordedAt')
    const dateColIndex = headers.findIndex(h => 
      h.toLowerCase().includes('timestamp') || 
      h.toLowerCase().includes('recordedat') ||
      h.toLowerCase().includes('createdat')
    );
    
    if (dateColIndex === -1) return;
    
    const rowsToArchive = [];
    const rowsToKeep = [headers]; // Keep headers
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowDate = new Date(row[dateColIndex]);
      
      if (rowDate < beforeDate) {
        // Archive this row
        rowsToArchive.push([
          new Date(),
          sheetName,
          JSON.stringify(row)
        ]);
      } else {
        // Keep this row
        rowsToKeep.push(row);
      }
    }
    
    // Write archived rows
    if (rowsToArchive.length > 0) {
      archiveSheet.getRange(archiveSheet.getLastRow() + 1, 1, rowsToArchive.length, 3)
        .setValues(rowsToArchive);
      totalArchived += rowsToArchive.length;
      
      // Clear and rewrite original sheet
      sheet.clear();
      sheet.getRange(1, 1, rowsToKeep.length, rowsToKeep[0].length)
        .setValues(rowsToKeep);
    }
  });
  
  return {
    success: true,
    archivedCount: totalArchived,
    archiveSheetName: archiveSheetName,
    message: `Archive ${totalArchived} รายการสำเร็จ`
  };
}

/**
 * Clean up duplicate records
 */
function cleanupDuplicates(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('ไม่พบ Sheet: ' + sheetName);
  }
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  // Find unique identifier columns (id, userId, email, etc.)
  const idColIndex = headers.findIndex(h => 
    h.toLowerCase() === 'id' || 
    h.toLowerCase() === 'userid' ||
    h.toLowerCase() === 'email'
  );
  
  if (idColIndex === -1) {
    throw new Error('ไม่พบคอลัมน์ ID สำหรับตรวจสอบข้อมูลซ้ำ');
  }
  
  const seen = new Set();
  const uniqueRows = [headers];
  let removedCount = 0;
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const identifier = row[idColIndex];
    
    if (!seen.has(identifier)) {
      seen.add(identifier);
      uniqueRows.push(row);
    } else {
      removedCount++;
    }
  }
  
  // Rewrite sheet with unique rows only
  if (removedCount > 0) {
    sheet.clear();
    sheet.getRange(1, 1, uniqueRows.length, uniqueRows[0].length)
      .setValues(uniqueRows);
  }
  
  return {
    success: true,
    removedCount: removedCount,
    message: `ลบข้อมูลซ้ำ ${removedCount} รายการสำเร็จ`
  };
}

/**
 * Delete old records with option to keep latest per user
 */
function deleteOldRecords(options) {
  const sheetName = options.sheetName;
  const beforeDate = new Date(options.beforeDate);
  const keepLatestPerUser = options.keepLatestPerUser || 0;
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('ไม่พบ Sheet: ' + sheetName);
  }
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  // Find columns
  const dateColIndex = headers.findIndex(h => 
    h.toLowerCase().includes('timestamp') || 
    h.toLowerCase().includes('recordedat')
  );
  
  const userColIndex = headers.findIndex(h => 
    h.toLowerCase() === 'userid' ||
    h.toLowerCase() === 'email'
  );
  
  if (dateColIndex === -1) {
    throw new Error('ไม่พบคอลัมน์วันที่');
  }
  
  const rowsToKeep = [headers];
  let deletedCount = 0;
  
  if (keepLatestPerUser > 0 && userColIndex !== -1) {
    // Group by user and keep latest N records
    const userRecords = {};
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const userId = row[userColIndex];
      const rowDate = new Date(row[dateColIndex]);
      
      if (!userRecords[userId]) {
        userRecords[userId] = [];
      }
      
      userRecords[userId].push({ row, date: rowDate });
    }
    
    // Sort each user's records by date (newest first) and keep latest N
    Object.keys(userRecords).forEach(userId => {
      const records = userRecords[userId]
        .sort((a, b) => b.date - a.date)
        .slice(0, keepLatestPerUser);
      
      records.forEach(record => {
        rowsToKeep.push(record.row);
      });
      
      deletedCount += userRecords[userId].length - records.length;
    });
  } else {
    // Simple date-based deletion
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowDate = new Date(row[dateColIndex]);
      
      if (rowDate >= beforeDate) {
        rowsToKeep.push(row);
      } else {
        deletedCount++;
      }
    }
  }
  
  // Rewrite sheet
  if (deletedCount > 0) {
    sheet.clear();
    sheet.getRange(1, 1, rowsToKeep.length, rowsToKeep[0].length)
      .setValues(rowsToKeep);
  }
  
  return {
    success: true,
    deletedCount: deletedCount,
    message: `ลบข้อมูลเก่า ${deletedCount} รายการสำเร็จ`
  };
}

// ===============================================
// Add to main doPost handler
// ===============================================

function doPost(e) {
  const action = e.parameter.action;
  const data = JSON.parse(e.postData.contents || '{}');
  const token = e.parameter.token || data.token;
  
  // Verify token for protected actions
  const requiresAuth = [
    'archiveOldData',
    'cleanupDuplicates', 
    'deleteOldRecords'
  ];
  
  if (requiresAuth.includes(action)) {
    const user = verifyToken(token);
    if (!user || user.role !== 'instructor') {
      return ContentService.createTextOutput(JSON.stringify({
        error: 'Unauthorized: Instructor access required'
      })).setMimeType(ContentService.MimeType.JSON);
    }
  }
  
  try {
    let result;
    
    switch (action) {
      case 'archiveOldData':
        result = archiveOldData(data);
        break;
        
      case 'cleanupDuplicates':
        result = cleanupDuplicates(data.sheetName);
        break;
        
      case 'deleteOldRecords':
        result = deleteOldRecords(data);
        break;
        
      default:
        // ... existing actions ...
        break;
    }
    
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      error: error.message
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// ===============================================
// Add to main doGet handler  
// ===============================================

function doGet(e) {
  const action = e.parameter.action;
  const token = e.parameter.token;
  
  if (action === 'getSheetStats') {
    const user = verifyToken(token);
    if (!user || user.role !== 'instructor') {
      return ContentService.createTextOutput(JSON.stringify({
        error: 'Unauthorized'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    const stats = getSheetStats();
    return ContentService.createTextOutput(JSON.stringify(stats))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  // ... existing actions ...
}
