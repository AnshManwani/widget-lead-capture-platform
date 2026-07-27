import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: path.join(__dirname, "prisma", "schema.prisma"),
  migrate: {
    async adapter() {
      const { PrismaLibSql } = await import("@prisma/adapter-libsql");
      return new PrismaLibSql({
        url: process.env.DATABASE_URL || "file:./dev.db",
      });
    },
  },
  datasource: {
    url: process.env.DATABASE_URL || "file:./dev.db",
  },
});
