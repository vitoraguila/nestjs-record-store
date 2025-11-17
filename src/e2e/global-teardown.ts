import { StartedTestContainer } from 'testcontainers';

export default async function globalTeardown(): Promise<void> {
  console.log('🧹 Cleaning up test containers...');

  const mongoContainer = (global as any).__MONGO_CONTAINER__ as StartedTestContainer;
  const redisContainer = (global as any).__REDIS_CONTAINER__ as StartedTestContainer;

  if (mongoContainer) {
    await mongoContainer.stop();
    console.log('✅ Stopped MongoDB container');
  }

  if (redisContainer) {
    await redisContainer.stop();
    console.log('✅ Stopped Redis container');
  }

  console.log('✅ Test containers cleanup complete');
}
