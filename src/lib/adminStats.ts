import type {
  WalletAccount,
  WithdrawalRequestItem,
  WithdrawalStatus,
} from '../hooks/useBlueVault';

export function isAdminRoute(
  pathname: string,
  search: string,
  hash: string
): boolean {
  const cleanPath = pathname.replace(/\/+$/, '').toLowerCase();
  if (cleanPath === '/admin' || cleanPath === '/admin.html') {
    return true;
  }
  const cleanHash = hash.replace(/\/+$/, '').toLowerCase();
  if (cleanHash === '#/admin' || cleanHash.startsWith('#/admin?')) {
    return true;
  }
  try {
    const params = new URLSearchParams(search);
    return params.get('admin') === '1' || params.get('panel') === 'admin';
  } catch {
    return false;
  }
}

export function isAdminDemoPreview(search: string): boolean {
  try {
    const params = new URLSearchParams(search);
    return params.get('demo') === '1';
  } catch {
    return false;
  }
}

export interface AdminMetrics {
  pendingCount: number;
  pendingNetTotal: number;
  approvedCount: number;
  approvedNetTotal: number;
  paidCount: number;
  paidNetTotal: number;
  rejectedCount: number;
  totalFeesCollected: number;
  upiCount: number;
  bankCount: number;
  paypalCount: number;
  totalUsers: number;
  totalUserBalances: number;
  totalAdsWatched: number;
}

export function computeAdminMetrics(
  withdrawals: WithdrawalRequestItem[],
  users: WalletAccount[]
): AdminMetrics {
  let pendingCount = 0;
  let pendingNetTotal = 0;
  let approvedCount = 0;
  let approvedNetTotal = 0;
  let paidCount = 0;
  let paidNetTotal = 0;
  let rejectedCount = 0;
  let totalFeesCollected = 0;
  let upiCount = 0;
  let bankCount = 0;
  let paypalCount = 0;

  for (const w of withdrawals) {
    if (w.method === 'upi') upiCount += 1;
    else if (w.method === 'paypal') paypalCount += 1;
    else bankCount += 1;

    if (w.status === 'pending_approval') {
      pendingCount += 1;
      pendingNetTotal += w.netPayable;
    } else if (w.status === 'approved') {
      approvedCount += 1;
      approvedNetTotal += w.netPayable;
    } else if (w.status === 'paid') {
      paidCount += 1;
      paidNetTotal += w.netPayable;
      totalFeesCollected += w.feeAmount;
    } else if (w.status === 'rejected') {
      rejectedCount += 1;
    }
  }

  let totalUserBalances = 0;
  let totalAdsWatched = 0;
  for (const u of users) {
    totalUserBalances += Number(u.balance || 0);
    totalAdsWatched += Number(u.adsWatched || 0);
  }

  return {
    pendingCount,
    pendingNetTotal: Number(pendingNetTotal.toFixed(2)),
    approvedCount,
    approvedNetTotal: Number(approvedNetTotal.toFixed(2)),
    paidCount,
    paidNetTotal: Number(paidNetTotal.toFixed(2)),
    rejectedCount,
    totalFeesCollected: Number(totalFeesCollected.toFixed(2)),
    upiCount,
    bankCount,
    paypalCount,
    totalUsers: users.length,
    totalUserBalances: Number(totalUserBalances.toFixed(2)),
    totalAdsWatched,
  };
}

export function filterAdminWithdrawals(
  items: WithdrawalRequestItem[],
  statusFilter: 'all' | WithdrawalStatus,
  searchTerm: string
): WithdrawalRequestItem[] {
  const q = searchTerm.trim().toLowerCase();
  return items.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return (
      item.userName.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.destination.toLowerCase().includes(q) ||
      item.utrNumber.toLowerCase().includes(q) ||
      item.method.toLowerCase().includes(q)
    );
  });
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  // Neutralize CSV formula injection (=, +, -, @)
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildWithdrawalsCsv(items: WithdrawalRequestItem[]): string {
  const headers = [
    'Request ID',
    'User Name',
    'Method',
    'Destination',
    'Gross INR',
    'Fee INR',
    'Net Payable INR',
    'Status',
    'UTR / Txn ID',
    'Admin Note',
    'Verified By',
  ];
  const rows = items.map((w) => [
    w.id,
    w.userName,
    w.method.toUpperCase(),
    w.destination,
    w.grossAmount.toFixed(2),
    w.feeAmount.toFixed(2),
    w.netPayable.toFixed(2),
    w.status,
    w.utrNumber,
    w.adminNote,
    w.verifiedBy,
  ]);
  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
}
