-- Supabase can expose the "public" schema through its REST API. With row level
-- security on and no policies, that API can read and write nothing. The app
-- connects through Prisma as the owner of these tables, which row level
-- security does not restrict.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Project" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Education" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Experience" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
