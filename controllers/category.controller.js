import {
  createCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  updateCategory,
} from '../services/category.service.js';

export async function createCategoryHandler(request, response) {
  const category = await createCategory(request.body);
  response.status(201).json({ data: category });
}

export async function listCategoriesHandler(_request, response) {
  const categories = await listCategories();
  response.status(200).json({ data: categories });
}

export async function getCategoryHandler(request, response) {
  const category = await getCategoryById(request.params.categoryId);
  response.status(200).json({ data: category });
}

export async function updateCategoryHandler(request, response) {
  const category = await updateCategory(request.params.categoryId, request.body);
  response.status(200).json({ data: category });
}

export async function deleteCategoryHandler(request, response) {
  const category = await deleteCategory(request.params.categoryId);
  response.status(200).json({
    message: 'Category deactivated successfully.',
    data: category,
  });
}
