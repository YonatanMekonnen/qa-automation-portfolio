// Smoke test: one virtual user for 30 seconds. Proves the scripts and the system work before a real load run.
import { browse, useCart, resetData, think } from './lib.js';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  resetData();
}

export default function () {
  browse();
  useCart();
  think();
}
