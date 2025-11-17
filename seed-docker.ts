import * as mongoose from 'mongoose';
import { Record, RecordSchema } from './src/api/schemas/record.schema';
import * as fs from 'fs';
import { AppConfig } from './src/app.config';

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');
    
    const data = JSON.parse(fs.readFileSync('data.json', 'utf-8'));
    const recordModel: mongoose.Model<Record> = mongoose.model<Record>(
      'Record',
      RecordSchema,
    );

    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(AppConfig.mongoUrl);
    console.log('✅ Connected to MongoDB successfully!');

    // Clean existing collection
    console.log('🧹 Cleaning existing records...');
    await recordModel.deleteMany({});
    console.log('✅ Existing collection cleaned up.');

    // Insert new records
    console.log('📦 Inserting sample records...');
    const records = await recordModel.insertMany(data);
    console.log(`✅ Inserted ${records.length} records successfully!`);

    mongoose.disconnect();
    console.log('🎉 Database seeding completed!');
  } catch (error) {
    console.error('❌ Error setting up the database:', error);
    mongoose.disconnect();
    process.exit(1);
  }
}

seedDatabase();