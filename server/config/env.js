import 'dotenv/config';

const port = Number(process.env.PORT || 5000);
const mongodbUri = process.env.MONGODB_URI;
const jwtAccessSecret = process.env.JWT_ACCESS_SECRET;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a whole number between 1 and 65535.');
}

if (!mongodbUri || !mongodbUri.trim()) {
  throw new Error('MONGODB_URI is required. Set it in the project .env file.');
}

if (!jwtAccessSecret || Buffer.byteLength(jwtAccessSecret, 'utf8') < 32) {
  throw new Error(
    'JWT_ACCESS_SECRET must be set to a private value of at least 32 bytes.',
  );
}

export const config = {
  port,
  mongodbUri,
  jwtAccessSecret,
  jwtAccessExpiresIn: '15m',
};
