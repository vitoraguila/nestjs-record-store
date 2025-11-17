import { GenericContainer, StartedTestContainer } from 'testcontainers';

export default async function globalSetup(): Promise<void> {
  console.log('🐳 Starting test containers...');

  console.log('📦 Starting MongoDB container...');
  const mongoContainer: StartedTestContainer = await new GenericContainer('mongo:7')
    .withExposedPorts(27017)
    .withStartupTimeout(60000)
    .start();

  console.log('🔴 Starting Redis container...');
  const redisContainer: StartedTestContainer = await new GenericContainer('redis:7-alpine')
    .withExposedPorts(6379)
    .withStartupTimeout(30000)
    .start();

  const mongoHost = mongoContainer.getHost();
  const mongoPort = mongoContainer.getMappedPort(27017);
  const mongoUrl = `mongodb://${mongoHost}:${mongoPort}/test`;

  // Set environment variables for tests
  process.env.MONGO_URL = mongoUrl;
  process.env.REDIS_HOST = redisContainer.getHost();
  process.env.REDIS_PORT = redisContainer.getMappedPort(6379).toString();
  process.env.NODE_ENV = 'test';

  // Store references for teardown
  (global as any).__MONGO_CONTAINER__ = mongoContainer;
  (global as any).__REDIS_CONTAINER__ = redisContainer;

  console.log('✅ Test containers started successfully');
  console.log(`MongoDB: ${mongoUrl}`);
  console.log(`Redis: ${redisContainer.getHost()}:${redisContainer.getMappedPort(6379)}`);
}
