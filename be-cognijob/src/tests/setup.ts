process.env.NODE_ENV = "test";
process.env.PORT = "3001";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/cognijob_test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret-1234567890";
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1d";
process.env.APP_BASE_URL = process.env.APP_BASE_URL ?? "http://localhost:3001";
process.env.FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";
