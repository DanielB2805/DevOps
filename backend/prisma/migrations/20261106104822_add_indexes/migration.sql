-- CreateIndex
CREATE INDEX "idx_comments_recipe_id" ON "comments"("recipe_id");

-- CreateIndex
CREATE INDEX "idx_ingredients_recipe_id" ON "ingredients"("recipe_id");

-- CreateIndex
CREATE INDEX "idx_likes_recipe_created" ON "likes"("recipe_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_recipe_categories_category_id" ON "recipe_categories"("category_id");

-- CreateIndex
CREATE INDEX "idx_recipes_author_id" ON "recipes"("author_id");

-- CreateIndex
CREATE INDEX "idx_recipes_published_at" ON "recipes"("published_at");

-- CreateIndex
CREATE INDEX "idx_steps_recipe_id" ON "steps"("recipe_id");
