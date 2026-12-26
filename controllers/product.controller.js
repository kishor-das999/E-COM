import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../services/product.service.js';

export async function createProductHandler(request, response) {
  const product = await createProduct(request.body);
  response.status(201).json({ data: product });
}

export async function listProductsHandler(request, response) {
  const result = await listProducts(request.validatedQuery);
  response.status(200).json(result);
}

export async function getProductHandler(request, response) {
  const product = await getProductById(request.params.productId);
  response.status(200).json({ data: product });
}

export async function updateProductHandler(request, response) {
  const product = await updateProduct(request.params.productId, request.body);
  response.status(200).json({ data: product });
}

export async function deleteProductHandler(request, response) {
  const product = await deleteProduct(request.params.productId);
  response.status(200).json({
    message: 'Product deactivated successfully.',
    data: product,
  });
}
