import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import adminRoutes from '../routes/admin.routes.js';
import authRoutes from '../routes/auth.routes.js';
import cartRoutes from '../routes/cart.routes.js';
import categoryRoutes from '../routes/category.routes.js';
import orderRoutes from '../routes/order.routes.js';
import paymentRoutes from '../routes/payment.routes.js';
import productRoutes from '../routes/product.routes.js';
import reviewRoutes from '../routes/review.routes.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { notFound } from '../middleware/notFound.js';

const app = express();
const clientBuildDirectory = fileURLToPath(
  new URL('../client/dist/', import.meta.url),
);
const clientIndexPath = fileURLToPath(
  new URL('../client/dist/index.html', import.meta.url),
);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'img-src': ["'self'", 'data:', 'https:'],
      },
    },
  }),
);
app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    message: 'E-COM API is running.',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', paymentRoutes);
app.use('/api', reviewRoutes);
app.use(express.static(clientBuildDirectory));
app.get(/^(?!\/api(?:\/|$)).*/, (request, response, next) => {
  if (existsSync(clientIndexPath)) {
    return response.sendFile(clientIndexPath);
  }

  if (request.path === '/') {
    return response.status(200).json({
      status: 'ok',
      message: 'Welcome to the E-COM API. Use /api/health to check its status.',
    });
  }

  next();
});
app.use(notFound);
app.use(errorHandler);

export default app;
