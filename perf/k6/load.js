// Load test: ramps to 25 concurrent shoppers, holds, then ramps down.
// 80% of shoppers only browse, 20% also use the cart, close to a typical e-commerce mix.
import { browse, useCart, resetData, think } from './lib.js';

export const options = {
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 25 },
        { duration: '1m', target: 25 },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    'http_req_duration{name:GET /api/products}': ['p(95)<300'],
    'http_req_duration{group:::cart}': ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  resetData();
}

export default function () {
  browse();
  if (Math.random() < 0.2) useCart();
  think();
}

export function handleSummary(data) {
  return {
    'reports/k6-load-summary.json': JSON.stringify(data, null, 2),
    stdout: `\nk6 load test: ${data.metrics.http_reqs.values.count} requests, ` +
      `p95 ${data.metrics.http_req_duration.values['p(95)'].toFixed(1)} ms, ` +
      `error rate ${(data.metrics.http_req_failed.values.rate * 100).toFixed(2)}%\n`,
  };
}
