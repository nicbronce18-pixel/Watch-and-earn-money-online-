import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWithdrawalsCsv,
  computeAdminMetrics,
  filterAdminWithdrawals,
  isAdminRoute,
} from './adminStats.ts';

const MOCK_WITHDRAWALS = [
  {
    id: 'WD-1',
    uid: 'u1',
    userName: 'Aarav Sharma',
    method: 'upi' as const,
    destination: 'aarav@okhdfcbank',
    grossAmount: 200,
    feePercent: 5,
    feeAmount: 10,
    netPayable: 190,
    status: 'pending_approval' as const,
    utrNumber: '',
    adminNote: '',
    verifiedBy: '',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'WD-2',
    uid: 'u2',
    userName: 'Ananya Verma',
    method: 'bank' as const,
    destination: 'HDFC Bank · •••• 1234',
    grossAmount: 500,
    feePercent: 5,
    feeAmount: 25,
    netPayable: 475,
    status: 'approved' as const,
    utrNumber: '',
    adminNote: 'Queued',
    verifiedBy: 'nicbronce18@gmail.com',
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
  {
    id: 'WD-3',
    uid: 'u3',
    userName: 'Rohan Kulkarni',
    method: 'upi' as const,
    destination: 'rohan@ybl',
    grossAmount: 300,
    feePercent: 5,
    feeAmount: 15,
    netPayable: 285,
    status: 'paid' as const,
    utrNumber: 'UPI99228811',
    adminNote: 'Paid via IMPS',
    verifiedBy: 'nicbronce18@gmail.com',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  },
  {
    id: 'WD-4',
    uid: 'u4',
    userName: 'Priya Nair',
    method: 'paypal' as const,
    destination: 'priya@example.com',
    grossAmount: 150,
    feePercent: 5,
    feeAmount: 7.5,
    netPayable: 142.5,
    status: 'pending_approval' as const,
    utrNumber: '',
    adminNote: '',
    verifiedBy: '',
    createdAtMs: 4000,
    updatedAtMs: 4000,
  },
];

const MOCK_USERS = [
  {
    uid: 'u1',
    displayName: 'Aarav Sharma',
    email: 'aarav@example.com',
    photoURL: '',
    balance: 150,
    totalEarned: 800,
    adsWatched: 52,
    cardLast4: '1234',
    referralCode: 'BV1234IN',
    upiId: 'aarav@okhdfcbank',
    paypalEmail: '',
    bankHolderName: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
    countryCode: 'IN',
    currencyCode: 'INR',
  },
];

test('isAdminRoute detects /admin, /admin.html, ?admin=1, and #/admin accurately', () => {
  assert.equal(isAdminRoute('/admin', '', ''), true);
  assert.equal(isAdminRoute('/admin/', '', ''), true);
  assert.equal(isAdminRoute('/admin.html', '', ''), true);
  assert.equal(isAdminRoute('/', '?admin=1', ''), true);
  assert.equal(isAdminRoute('/', '', '#/admin'), true);
  assert.equal(isAdminRoute('/', '', ''), false);
  assert.equal(isAdminRoute('/wallet', '?autostart=1', ''), false);
});

test('computeAdminMetrics calculates pending, approved, paid, fees, and user totals accurately', () => {
  const m = computeAdminMetrics(MOCK_WITHDRAWALS, MOCK_USERS);
  assert.equal(m.pendingCount, 2);
  assert.equal(m.pendingNetTotal, 332.5);
  assert.equal(m.approvedCount, 1);
  assert.equal(m.approvedNetTotal, 475);
  assert.equal(m.paidCount, 1);
  assert.equal(m.paidNetTotal, 285);
  assert.equal(m.totalFeesCollected, 15);
  assert.equal(m.upiCount, 2);
  assert.equal(m.bankCount, 1);
  assert.equal(m.paypalCount, 1);
  assert.equal(m.totalUsers, 1);
  assert.equal(m.totalUserBalances, 150);
  assert.equal(m.totalAdsWatched, 52);
});

test('filterAdminWithdrawals filters by status and search query', () => {
  assert.equal(filterAdminWithdrawals(MOCK_WITHDRAWALS, 'pending_approval', '').length, 2);
  assert.equal(filterAdminWithdrawals(MOCK_WITHDRAWALS, 'all', 'UPI99228811').length, 1);
  assert.equal(filterAdminWithdrawals(MOCK_WITHDRAWALS, 'all', 'priya@example.com').length, 1);
  assert.equal(filterAdminWithdrawals(MOCK_WITHDRAWALS, 'all', 'ananya').length, 1);
  assert.equal(filterAdminWithdrawals(MOCK_WITHDRAWALS, 'rejected', '').length, 0);
});

test('buildWithdrawalsCsv generates valid CSV and neutralizes formula prefixes', () => {
  const csv = buildWithdrawalsCsv([
    { ...MOCK_WITHDRAWALS[0], adminNote: '=SUM(A1:A2)' },
  ]);
  assert.ok(csv.includes('Request ID,User Name,Method'));
  assert.ok(csv.includes("'=SUM(A1:A2)"));
});
