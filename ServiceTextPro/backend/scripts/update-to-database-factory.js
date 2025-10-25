// Script to update all files to use DatabaseFactory instead of SQLiteDatabase
const fs = require('fs');
const path = require('path');

const files = [
  'src/controllers/caseController.ts',
  'src/controllers/chatController.ts',
  'src/controllers/crmController.ts',
  'src/controllers/marketplaceController.ts',
  'src/controllers/referralController.ts',
  'src/controllers/smsController.ts',
  'src/middleware/auth.ts',
  'src/services/AuthService.ts',
  'src/services/ChatTokenService.ts',
  'src/services/NotificationService.ts',
  'src/services/ReviewService.ts',
  'src/services/SMSActivityService.ts',
  'src/services/SecurityEnhancementService.ts',
  'src/services/SmartMatchingService.ts',
  'src/services/ReferralService.ts',
  'src/server.ts'
];

let updatedCount = 0;

files.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  Skipping ${file} (not found)`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf-8');
  let modified = false;

  // Replace import statement
  if (content.includes("import { SQLiteDatabase } from '../models/SQLiteDatabase'")) {
    content = content.replace(
      "import { SQLiteDatabase } from '../models/SQLiteDatabase'",
      "import { DatabaseFactory } from '../models/DatabaseFactory'"
    );
    modified = true;
  }

  // Replace new SQLiteDatabase() with DatabaseFactory.getDatabase()
  if (content.includes('new SQLiteDatabase()')) {
    content = content.replace(
      /new SQLiteDatabase\(\)/g,
      'DatabaseFactory.getDatabase()'
    );
    modified = true;
  }

  // Replace const db = new SQLiteDatabase() with const db = DatabaseFactory.getDatabase()
  if (content.includes('const db = new SQLiteDatabase()')) {
    content = content.replace(
      /const db = new SQLiteDatabase\(\)/g,
      'const db = DatabaseFactory.getDatabase()'
    );
    modified = true;
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`✅ Updated ${file}`);
    updatedCount++;
  } else {
    console.log(`⏭️  No changes needed for ${file}`);
  }
});

console.log(`\n✅ Updated ${updatedCount} files to use DatabaseFactory`);
