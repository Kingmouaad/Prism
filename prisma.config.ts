import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile();
} catch {
  // no .env on the host: the variables are already set
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL },
});
