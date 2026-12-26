import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

export async function createCategory(categoryData) {
  return Category.create(categoryData);
}

export async function listCategories() {
  return Category.find({ isActive: true }).sort({ name: 1 });
}

export async function getCategoryById(categoryId) {
  const category = await Category.findOne({
    _id: categoryId,
    isActive: true,
  });

  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  return category;
}

export async function updateCategory(categoryId, changes) {
  const existingCategory = await Category.findById(categoryId);

  if (!existingCategory) {
    throw new ApiError(404, 'Category not found.');
  }

  if (changes.isActive === false) {
    const activeProductCount = await Product.countDocuments({
      category: categoryId,
      isActive: true,
    });

    if (activeProductCount > 0) {
      throw new ApiError(
        409,
        "Move or deactivate this category's active products before deactivating the category.",
      );
    }
  }

  return Category.findByIdAndUpdate(categoryId, changes, {
    new: true,
    runValidators: true,
  });
}

export async function deleteCategory(categoryId) {
  const category = await Category.findOne({
    _id: categoryId,
    isActive: true,
  });

  if (!category) {
    throw new ApiError(404, 'Active category not found.');
  }

  const activeProductCount = await Product.countDocuments({
    category: categoryId,
    isActive: true,
  });

  if (activeProductCount > 0) {
    throw new ApiError(
      409,
      "Move or deactivate this category's active products before deleting the category.",
    );
  }

  category.isActive = false;
  await category.save();
  return category;
}
