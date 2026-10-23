CREATE TABLE "card_comments" (
    "id" TEXT NOT NULL,
    "card_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "card_comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "card_comments_card_id_created_at_idx" ON "card_comments"("card_id", "created_at");

ALTER TABLE "card_comments" ADD CONSTRAINT "card_comments_card_id_fkey"
    FOREIGN KEY ("card_id") REFERENCES "cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "card_comments" ADD CONSTRAINT "card_comments_author_id_fkey"
    FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
