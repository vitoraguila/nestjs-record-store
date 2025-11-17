import * as mongoose from 'mongoose';
import { Record, RecordSchema } from './src/api/schemas/record.schema';
import { AppConfig } from './src/app.config';

const artists = [
  'The Beatles', 'Led Zeppelin', 'Pink Floyd', 'The Rolling Stones', 'Queen',
  'AC/DC', 'Metallica', 'Nirvana', 'Pearl Jam', 'Radiohead', 'The Who',
  'Black Sabbath', 'Deep Purple', 'Iron Maiden', 'Judas Priest', 'Motorhead',
  'The Clash', 'Sex Pistols', 'The Ramones', 'Dead Kennedys', 'Minor Threat',
  'Joy Division', 'The Cure', 'Depeche Mode', 'New Order', 'The Smiths',
  'Bob Dylan', 'Neil Young', 'Johnny Cash', 'Willie Nelson', 'Dolly Parton',
  'Miles Davis', 'John Coltrane', 'Duke Ellington', 'Charlie Parker', 'Thelonious Monk',
  'Kraftwerk', 'Daft Punk', 'Aphex Twin', 'The Chemical Brothers', 'Massive Attack',
  'Dr. Dre', 'Tupac', 'The Notorious B.I.G.', 'Eminem', 'Kendrick Lamar'
];

const albumPrefixes = [
  'Greatest Hits', 'Live at', 'The Best of', 'Unplugged', 'Sessions',
  'Chronicles', 'Anthology', 'Collection', 'Essential', 'Rarities',
  'B-Sides', 'Demos', 'Acoustic', 'Electric', 'Studio Sessions'
];

const formats = ['Vinyl', 'CD', 'Cassette', 'Digital'];
const categories = ['Rock', 'Pop', 'Jazz', 'Indie', 'Alternative', 'Classical', 'Hip-Hop'];

function generateRandomRecord(index: number) {
  const artistIndex = index % artists.length;
  const albumIndex = index % albumPrefixes.length;
  const formatIndex = index % formats.length;
  
  const artist = `${artists[artistIndex]} ${Math.floor(index / artists.length)}`;
  const albumPrefix = albumPrefixes[albumIndex];
  const albumNumber = Math.floor(index / albumPrefixes.length) + 1;
  const album = `${albumPrefix} Vol. ${albumNumber}`;
  const format = formats[formatIndex];
  
  const category = categories[Math.floor(Math.random() * categories.length)];
  const price = Math.floor(Math.random() * 40) + 10;
  const qty = Math.floor(Math.random() * 100);
  
  // Generate a fake MBID (36 chars with hyphens)
  const mbid = `${Math.random().toString(36).substr(2, 8)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 12)}`;
  
  return {
    artist,
    album,
    price,
    qty,
    format,
    category,
    mbid,
  };
}

async function seed100kDocker() {
  try {
    console.log('🚀 Starting 100k records seeding for Docker...');
    
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(AppConfig.mongoUrl);
    console.log('✅ Connected to MongoDB successfully!');

    const recordModel: mongoose.Model<Record> = mongoose.model<Record>(
      'Record',
      RecordSchema,
    );

    console.log('🧹 Clearing existing records...');
    await recordModel.deleteMany({});
    console.log('✅ Existing records cleared!');

    console.log('🏭 Generating and inserting 100,000 records...');
    const batchSize = 1000;
    const totalRecords = 100000;
    let insertedCount = 0;

    for (let i = 0; i < totalRecords; i += batchSize) {
      const batch = [];
      const currentBatchSize = Math.min(batchSize, totalRecords - i);
      
      for (let j = 0; j < currentBatchSize; j++) {
        batch.push(generateRandomRecord(i + j));
      }

      try {
        await recordModel.insertMany(batch);
        insertedCount += currentBatchSize;
      } catch (error) {
        if (error.code === 11000) {
          // Handle duplicate key errors by inserting records one by one
          for (const record of batch) {
            try {
              await recordModel.create(record);
              insertedCount++;
            } catch (singleError) {
              if (singleError.code !== 11000) {
                throw singleError;
              }
              // Skip duplicate records
            }
          }
        } else {
          throw error;
        }
      }
      
      // Progress indicator
      const percentage = Math.round((insertedCount / totalRecords) * 100);
      console.log(`📦 Inserted ${insertedCount}/${totalRecords} records (${percentage}%)...`);
    }

    console.log('📊 Creating database indexes for optimal performance...');
    await recordModel.collection.createIndex({ artist: 1 });
    await recordModel.collection.createIndex({ album: 1 });
    await recordModel.collection.createIndex({ category: 1 });
    await recordModel.collection.createIndex({ format: 1 });
    await recordModel.collection.createIndex({ artist: 1, album: 1, format: 1 }, { unique: true });
    await recordModel.collection.createIndex({ artist: 'text', album: 'text', category: 'text' });
    
    console.log('🎉 Database seeding completed successfully!');
    console.log(`✅ Total records inserted: ${totalRecords}`);
    console.log('🔍 Performance indexes created for faster queries');
    
    mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    mongoose.disconnect();
    process.exit(1);
  }
}

seed100kDocker();