import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

const error = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message'],
      properties: { code: { type: 'string' }, message: { type: 'string' } },
    },
  },
};

const product = {
  type: 'object',
  required: ['id', 'name', 'category', 'priceCents', 'stock'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^p-\\d+$' },
    name: { type: 'string', minLength: 1 },
    category: { type: 'string' },
    priceCents: { type: 'integer', minimum: 0 },
    stock: { type: 'integer', minimum: 0 },
  },
};

const cart = {
  type: 'object',
  required: ['items', 'subtotalCents', 'shippingCents', 'totalCents'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        required: ['productId', 'name', 'unitPriceCents', 'quantity', 'lineTotalCents'],
        properties: {
          productId: { type: 'string' },
          name: { type: 'string' },
          unitPriceCents: { type: 'integer' },
          quantity: { type: 'integer', minimum: 1 },
          lineTotalCents: { type: 'integer' },
        },
      },
    },
    subtotalCents: { type: 'integer', minimum: 0 },
    shippingCents: { type: 'integer', minimum: 0 },
    totalCents: { type: 'integer', minimum: 0 },
  },
};

const order = {
  type: 'object',
  required: ['id', 'status', 'createdAt', 'shipping', 'items', 'totalCents'],
  properties: {
    id: { type: 'string', pattern: '^ord-[0-9a-f]{8}$' },
    status: { const: 'CONFIRMED' },
    createdAt: { type: 'string', format: 'date-time' },
    shipping: {
      type: 'object',
      required: ['fullName', 'address', 'city'],
      properties: { fullName: { type: 'string' }, address: { type: 'string' }, city: { type: 'string' } },
    },
    items: cart.properties.items,
    totalCents: { type: 'integer' },
  },
};

export const validate = {
  error: ajv.compile(error),
  product: ajv.compile(product),
  productList: ajv.compile({
    type: 'object',
    required: ['count', 'products'],
    properties: { count: { type: 'integer' }, products: { type: 'array', items: product } },
  }),
  cart: ajv.compile(cart),
  order: ajv.compile(order),
};

/** Turns Ajv errors into a readable assertion message. */
export const why = (fn: { errors?: unknown }) => JSON.stringify(fn.errors, null, 2);
