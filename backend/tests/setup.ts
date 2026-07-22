import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

let mongoReplSet: MongoMemoryReplSet;

process.env.NODE_ENV = "test";

beforeAll(async () => {
  mongoReplSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: "wiredTiger",
    },
  });

  const mongoUri = mongoReplSet.getUri();
  process.env.MONGO_URI = mongoUri;

  await mongoose.connect(mongoUri);
}, 120_000);

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const { collections } = mongoose.connection;

  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({})),
  );
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }

  if (mongoReplSet) {
    await mongoReplSet.stop();
  }
});
