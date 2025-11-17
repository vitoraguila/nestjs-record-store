import * as mongoose from 'mongoose';
import { Record, RecordSchema } from './src/api/schemas/record.schema';
import { AppConfig } from './src/app.config';
import * as readline from 'readline';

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
  const artist = artists[Math.floor(Math.random() * artists.length)];
  const albumPrefix = albumPrefixes[Math.floor(Math.random() * albumPrefixes.length)];
  const album = `${albumPrefix} Vol. ${Math.floor(Math.random() * 20) + 1}`;
  const format = formats[Math.floor(Math.random() * formats.length)];
  const category = categories[Math.floor(Math.random() * categories.length)];
  const price = Math.floor(Math.random() * 40) + 10;
  const qty = Math.floor(Math.random() * 100);
  
  // Generate a fake MBID (36 chars with hyphens)
  const mbid = `${Math.random().toString(36).substr(2, 8)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 12)}`;
  
  return {
    artist: `${artist} ${index % 1000}`, // Add variation to artist names
    album,
    price,
    qty,
    format,
    category,
    mbid,
  };
}

async function seed100k() {
  try {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(
      'This will populate the database with 100,000 records. Continue? (Y/N): ',
      async (answer) => {
        rl.close();

        if (answer.toLowerCase() !== 'y') {
          console.log('Cancelled.');
          return;
        }

        console.log('Connecting to database...');
        await mongoose.connect(AppConfig.mongoUrl);

        const recordModel: mongoose.Model<Record> = mongoose.model<Record>(
          'Record',
          RecordSchema,
        );

        console.log('Clearing existing records...');
        await recordModel.deleteMany({});

        console.log('Generating 100,000 records...');
        const batchSize = 1000;
        const totalRecords = 100000;

        for (let i = 0; i < totalRecords; i += batchSize) {
          const batch = [];
          const currentBatchSize = Math.min(batchSize, totalRecords - i);
          
          for (let j = 0; j < currentBatchSize; j++) {
            batch.push(generateRandomRecord(i + j));
          }

          await recordModel.insertMany(batch);
          console.log(`Inserted ${i + currentBatchSize}/${totalRecords} records...`);
        }

        console.log(`✅ Successfully inserted ${totalRecords} records!`);
        
        // Create indexes for better performance
        console.log('Creating database indexes...');
        await recordModel.collection.createIndex({ artist: 1 });
        await recordModel.collection.createIndex({ album: 1 });
        await recordModel.collection.createIndex({ category: 1 });
        await recordModel.collection.createIndex({ format: 1 });
        await recordModel.collection.createIndex({ artist: 1, album: 1, format: 1 }, { unique: true });
        await recordModel.collection.createIndex({ artist: 'text', album: 'text', category: 'text' });
        
        console.log('✅ Database indexes created!');
        
        mongoose.disconnect();
      },
    );
  } catch (error) {
    console.error('Error seeding database:', error);
    mongoose.disconnect();
  }
}

seed100k();