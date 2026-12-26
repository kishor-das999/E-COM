import assert from 'node:assert/strict';
import test from 'node:test';
import { registrationSchema } from '../validators/auth.validators.js';
import { addCartItemSchema } from '../validators/cart.validators.js';
import { updateProductSchema } from '../validators/product.validators.js';
import { createReviewSchema } from '../validators/review.validators.js';
import { updateUserRoleSchema } from '../validators/admin.validators.js';

test('registration normalizes email and rejects weak passwords or role injection', () => {
  const valid = registrationSchema.safeParse({
    name: 'Example User',
    email: ' USER@example.com ',
    password: 'correct-horse-battery-staple',
  });

  assert.equal(valid.success, true);
  assert.equal(valid.data.email, 'user@example.com');
  assert.equal(
    registrationSchema.safeParse({
      name: 'Example User',
      email: 'user@example.com',
      password: 'short',
    }).success,
    false,
  );
  assert.equal(
    registrationSchema.safeParse({
      name: 'Example User',
      email: 'user@example.com',
      password: 'correct-horse-battery-staple',
      role: 'admin',
    }).success,
    false,
  );
});

test('cart and product update validators reject invalid values and empty updates', () => {
  assert.equal(
    addCartItemSchema.safeParse({
      productId: '0123456789abcdef01234567',
      quantity: 1,
    }).success,
    true,
  );
  assert.equal(
    addCartItemSchema.safeParse({
      productId: 'not-an-id',
      quantity: 1.5,
    }).success,
    false,
  );
  assert.equal(updateProductSchema.safeParse({}).success, false);
});

test('review and role validators reject client-controlled or unsupported fields', () => {
  assert.equal(createReviewSchema.safeParse({ rating: 5 }).success, true);
  assert.equal(
    createReviewSchema.safeParse({ rating: 5, verifiedPurchase: true }).success,
    false,
  );
  assert.equal(
    updateUserRoleSchema.safeParse({ role: 'admin', isActive: false }).success,
    false,
  );
});
