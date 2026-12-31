import { type FormEvent, useEffect, useState } from 'react';
import type {
  AdminBanner,
  AdminBroadcastNotification,
  AdminCustomOffer,
  AdminPaymentMethod,
  AppConfig,
} from '../lib/adminConfig';

interface AdminConfigSectionProps {
  config: AppConfig;
  onSave: (next: AppConfig) => Promise<{ ok: boolean; error?: string }>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminConfigSection({ config, onSave, onToast }: AdminConfigSectionProps) {
  const [draft, setDraft] = useState<AppConfig>(config);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const setNum = (key: keyof AppConfig, raw: string) => {
    const parsed = raw === '' ? 0 : Number(raw);
    setDraft((prev) => ({ ...prev, [key]: Number.isFinite(parsed) ? parsed : 0 }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await onSave(draft);
      if (res.ok) onToast('Configuration saved!');
      else onToast(res.error || 'Could not save configuration.', 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="App Configuration">
      <h1 className="text-[21px] font-semibold text-white mb-5">App Configuration</h1>
      <form
        onSubmit={handleSubmit}
        className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <div>
            <h2 className="text-[15px] font-semibold text-white mb-4">Rewards &amp; Limits</h2>
            <div className="space-y-3.5">
              <div>
                <label htmlFor="cfg-daily-bonus" className="block text-xs text-[#9a92b8] mb-1.5">
                  Daily Bonus Coins
                </label>
                <input
                  id="cfg-daily-bonus"
                  type="number"
                  value={draft.dailyBonusCoins}
                  onChange={(e) => setNum('dailyBonusCoins', e.target.value)}
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-ref-referrer" className="block text-xs text-[#9a92b8] mb-1.5">
                  Referral Reward (Referrer)
                </label>
                <input
                  id="cfg-ref-referrer"
                  type="number"
                  value={draft.refRewardReferrer}
                  onChange={(e) => setNum('refRewardReferrer', e.target.value)}
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-ref-referee" className="block text-xs text-[#9a92b8] mb-1.5">
                  Referral Reward (Referee)
                </label>
                <input
                  id="cfg-ref-referee"
                  type="number"
                  value={draft.refRewardReferee}
                  onChange={(e) => setNum('refRewardReferee', e.target.value)}
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-streak" className="block text-xs text-[#9a92b8] mb-1.5">
                  Daily Streak Coins (Comma separated 7 values)
                </label>
                <input
                  id="cfg-streak"
                  type="text"
                  value={draft.streakCoins}
                  onChange={(e) => setDraft((p) => ({ ...p, streakCoins: e.target.value }))}
                  placeholder="10,20,30,40,50,60,100"
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cfg-spin-reward" className="block text-xs text-[#9a92b8] mb-1.5">
                    Spin Wheel Reward
                  </label>
                  <input
                    id="cfg-spin-reward"
                    type="number"
                    value={draft.spinReward}
                    onChange={(e) => setNum('spinReward', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-spin-limit" className="block text-xs text-[#9a92b8] mb-1.5">
                    Spin Wheel Daily Limit
                  </label>
                  <input
                    id="cfg-spin-limit"
                    type="number"
                    value={draft.spinDailyLimit}
                    onChange={(e) => setNum('spinDailyLimit', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cfg-scratch-reward" className="block text-xs text-[#9a92b8] mb-1.5">
                    Scratch Card Reward
                  </label>
                  <input
                    id="cfg-scratch-reward"
                    type="number"
                    value={draft.scratchReward}
                    onChange={(e) => setNum('scratchReward', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-scratch-limit" className="block text-xs text-[#9a92b8] mb-1.5">
                    Scratch Card Daily Limit
                  </label>
                  <input
                    id="cfg-scratch-limit"
                    type="number"
                    value={draft.scratchDailyLimit}
                    onChange={(e) => setNum('scratchDailyLimit', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cfg-video-reward" className="block text-xs text-[#9a92b8] mb-1.5">
                    Video Earn Reward
                  </label>
                  <input
                    id="cfg-video-reward"
                    type="number"
                    value={draft.videoReward}
                    onChange={(e) => setNum('videoReward', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-video-limit" className="block text-xs text-[#9a92b8] mb-1.5">
                    Video Earn Daily Limit
                  </label>
                  <input
                    id="cfg-video-limit"
                    type="number"
                    value={draft.videoDailyLimit}
                    onChange={(e) => setNum('videoDailyLimit', e.target.value)}
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-[15px] font-semibold text-white mb-4">General &amp; Ads</h2>
            <div className="space-y-3.5">
              <div>
                <label htmlFor="cfg-rate" className="block text-xs text-[#9a92b8] mb-1.5">
                  Coin to Rupee Rate (Coins per ₹1)
                </label>
                <input
                  id="cfg-rate"
                  type="number"
                  value={draft.coinsPerInr}
                  onChange={(e) => setNum('coinsPerInr', e.target.value)}
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-telegram" className="block text-xs text-[#9a92b8] mb-1.5">
                  Social: Telegram Link
                </label>
                <input
                  id="cfg-telegram"
                  type="text"
                  value={draft.telegramUrl}
                  onChange={(e) => setDraft((p) => ({ ...p, telegramUrl: e.target.value }))}
                  placeholder="https://t.me/..."
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-youtube" className="block text-xs text-[#9a92b8] mb-1.5">
                  Social: YouTube Link
                </label>
                <input
                  id="cfg-youtube"
                  type="text"
                  value={draft.youtubeUrl}
                  onChange={(e) => setDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
                  placeholder="https://youtube.com/..."
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
              <div>
                <label htmlFor="cfg-instagram" className="block text-xs text-[#9a92b8] mb-1.5">
                  Social: Instagram Link
                </label>
                <input
                  id="cfg-instagram"
                  type="text"
                  value={draft.instagramUrl}
                  onChange={(e) => setDraft((p) => ({ ...p, instagramUrl: e.target.value }))}
                  placeholder="https://instagram.com/..."
                  className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
                />
              </div>
            </div>

            <h2 className="text-[15px] font-semibold text-white mt-6 mb-3">Ad Networks</h2>
            <div className="divide-y divide-[#2c2447]/60">
              <label className="flex items-center justify-between py-3 text-[13px] text-[#9a92b8] cursor-pointer">
                <span>Enable All Ads</span>
                <input
                  type="checkbox"
                  checked={draft.allAdsEnabled}
                  onChange={(e) => setDraft((p) => ({ ...p, allAdsEnabled: e.target.checked }))}
                  className="w-4 h-4 accent-[#7c3aed] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between py-3 text-[13px] text-[#9a92b8] cursor-pointer">
                <span>Unity Ads</span>
                <input
                  type="checkbox"
                  checked={draft.unityAdsEnabled}
                  onChange={(e) => setDraft((p) => ({ ...p, unityAdsEnabled: e.target.checked }))}
                  className="w-4 h-4 accent-[#7c3aed] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full mt-5 py-3 rounded-md bg-gradient-to-r from-[#7c3aed] to-[#9333ea] hover:opacity-95 text-white text-sm font-semibold cursor-pointer disabled:opacity-60 transition"
        >
          {saving ? 'Saving Configuration...' : 'Save Configuration'}
        </button>
      </form>
    </section>
  );
}

interface BannersSectionProps {
  banners: AdminBanner[];
  onAdd: (imageUrl: string, targetLink: string) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminBannersSection({ banners, onAdd, onDelete, onToast }: BannersSectionProps) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [targetLink, setTargetLink] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onAdd(imageUrl, targetLink);
      if (res.ok) {
        setImageUrl('');
        setTargetLink('');
        setOpen(false);
        onToast('Banner added!');
      } else {
        onToast(res.error || 'Could not add banner.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Home Sliding Banners">
      <h1 className="text-[21px] font-semibold text-white mb-4">Home Sliding Banners</h1>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-4 px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer"
      >
        + Add Banner
      </button>

      {open && (
        <form
          onSubmit={handleSave}
          className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 mb-4 space-y-3"
        >
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL (https://...)"
            aria-label="Banner image URL"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <input
            type="text"
            value={targetLink}
            onChange={(e) => setTargetLink(e.target.value)}
            placeholder="Target Link (Optional)"
            aria-label="Banner target link"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Banner'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
        <table className="w-full border-collapse min-w-[540px] text-left">
          <thead>
            <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
              <th className="py-3 px-3 font-medium">Image URL</th>
              <th className="py-3 px-3 font-medium">Link</th>
              <th className="py-3 px-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
            {banners.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-[#6b6388]">
                  No banners added yet.
                </td>
              </tr>
            ) : (
              banners.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-3 max-w-[280px] truncate text-white">{b.imageUrl}</td>
                  <td className="py-3 px-3 max-w-[220px] truncate text-[#d1cbe6]">
                    {b.targetLink || '-'}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => void onDelete(b.id).then((r) => r.ok && onToast('Banner deleted'))}
                      className="px-3 py-1.5 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface OffersSectionProps {
  offers: AdminCustomOffer[];
  onAdd: (input: {
    title: string;
    url: string;
    rewardCoins: number;
    timerSeconds: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminOffersSection({ offers, onAdd, onDelete, onToast }: OffersSectionProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [rewardCoins, setRewardCoins] = useState('20');
  const [timerSeconds, setTimerSeconds] = useState('30');
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onAdd({
        title,
        url,
        rewardCoins: Number(rewardCoins),
        timerSeconds: Number(timerSeconds),
      });
      if (res.ok) {
        setTitle('');
        setUrl('');
        setRewardCoins('20');
        setTimerSeconds('30');
        setOpen(false);
        onToast('Offer added!');
      } else {
        onToast(res.error || 'Could not add offer.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Custom Offers">
      <h1 className="text-[21px] font-semibold text-white mb-4">Custom Offers (YouTube / Web)</h1>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-4 px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer"
      >
        + Add Offer
      </button>

      {open && (
        <form
          onSubmit={handleSave}
          className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 mb-4 space-y-3"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Offer Title"
            aria-label="Offer title"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Offer URL (YouTube / Web)"
            aria-label="Offer URL"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="number"
              value={rewardCoins}
              onChange={(e) => setRewardCoins(e.target.value)}
              placeholder="Reward Coins"
              aria-label="Offer reward coins"
              className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
            />
            <input
              type="number"
              value={timerSeconds}
              onChange={(e) => setTimerSeconds(e.target.value)}
              placeholder="Timer (seconds)"
              aria-label="Offer timer seconds"
              className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Offer'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
        <table className="w-full border-collapse min-w-[600px] text-left">
          <thead>
            <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
              <th className="py-3 px-3 font-medium">Title</th>
              <th className="py-3 px-3 font-medium">URL</th>
              <th className="py-3 px-3 font-medium">Reward</th>
              <th className="py-3 px-3 font-medium">Timer</th>
              <th className="py-3 px-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
            {offers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#6b6388]">
                  No custom offers yet.
                </td>
              </tr>
            ) : (
              offers.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-3 font-medium text-white">{o.title}</td>
                  <td className="py-3 px-3 max-w-[220px] truncate text-[#d1cbe6]">{o.url}</td>
                  <td className="py-3 px-3 tabular-nums text-[#f5b921] font-semibold">
                    {o.rewardCoins} Coins
                  </td>
                  <td className="py-3 px-3 tabular-nums text-[#d1cbe6]">{o.timerSeconds}s</td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => void onDelete(o.id).then((r) => r.ok && onToast('Offer deleted'))}
                      className="px-3 py-1.5 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface PaymentsSectionProps {
  methods: AdminPaymentMethod[];
  onAdd: (name: string, minWithdrawInr: number, active: boolean) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminPaymentsSection({ methods, onAdd, onDelete, onToast }: PaymentsSectionProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [minWithdraw, setMinWithdraw] = useState('100');
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onAdd(name, Number(minWithdraw), active);
      if (res.ok) {
        setName('');
        setMinWithdraw('100');
        setActive(true);
        setOpen(false);
        onToast('Payment method saved!');
      } else {
        onToast(res.error || 'Could not save method.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Payment Methods">
      <h1 className="text-[21px] font-semibold text-white mb-4">Payment Methods</h1>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-4 px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer"
      >
        + Add Method
      </button>

      {open && (
        <form
          onSubmit={handleSave}
          className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 mb-4 space-y-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Method Name (e.g. UPI, PayPal)"
            aria-label="Payment method name"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <input
            type="number"
            value={minWithdraw}
            onChange={(e) => setMinWithdraw(e.target.value)}
            placeholder="Minimum Withdrawal Amount (₹)"
            aria-label="Minimum withdrawal amount"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
          <label className="flex items-center gap-3 text-[13px] text-white cursor-pointer">
            <span>Is Active?</span>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 accent-[#7c3aed] cursor-pointer"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Method'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
        <table className="w-full border-collapse min-w-[500px] text-left">
          <thead>
            <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
              <th className="py-3 px-3 font-medium">Name</th>
              <th className="py-3 px-3 font-medium">Min Withdraw</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
            {methods.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-[#6b6388]">
                  No payment methods added.
                </td>
              </tr>
            ) : (
              methods.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-3 font-medium text-white">{p.name}</td>
                  <td className="py-3 px-3 tabular-nums text-[#d1cbe6]">₹{p.minWithdrawInr}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase text-white ${
                        p.active ? 'bg-[#06b6a4]' : 'bg-[#ef4444]'
                      }`}
                    >
                      {p.active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => void onDelete(p.id).then((r) => r.ok && onToast('Method deleted'))}
                      className="px-3 py-1.5 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface NotificationsSectionProps {
  notifications: AdminBroadcastNotification[];
  onSend: (title: string, body: string, imageUrl: string) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function AdminNotificationsSection({
  notifications,
  onSend,
  onDelete,
  onToast,
}: NotificationsSectionProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await onSend(title, body, imageUrl);
      if (res.ok) {
        setTitle('');
        setBody('');
        setImageUrl('');
        onToast('Notification sent!');
      } else {
        onToast(res.error || 'Could not send notification.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Push Notifications">
      <h1 className="text-[21px] font-semibold text-white mb-4">Push Notifications</h1>
      <form
        onSubmit={handleSend}
        className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-5 mb-5 space-y-3.5"
      >
        <div>
          <label htmlFor="notif-title" className="block text-xs text-[#9a92b8] mb-1.5">
            Notification Title
          </label>
          <input
            id="notif-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
        </div>
        <div>
          <label htmlFor="notif-body" className="block text-xs text-[#9a92b8] mb-1.5">
            Message Body
          </label>
          <textarea
            id="notif-body"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Message"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none resize-y"
          />
        </div>
        <div>
          <label htmlFor="notif-img" className="block text-xs text-[#9a92b8] mb-1.5">
            Image URL (Optional)
          </label>
          <input
            id="notif-img"
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/image.png"
            className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2.5 text-[13px] text-white outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Sending...' : 'Send Notification'}
        </button>
      </form>

      <h2 className="text-[15px] font-semibold text-white mb-3">Recent Notifications</h2>
      <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
        <table className="w-full border-collapse min-w-[540px] text-left">
          <thead>
            <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
              <th className="py-3 px-3 font-medium">Title</th>
              <th className="py-3 px-3 font-medium">Message</th>
              <th className="py-3 px-3 font-medium">Date</th>
              <th className="py-3 px-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
            {notifications.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-[#6b6388]">
                  No notifications sent yet.
                </td>
              </tr>
            ) : (
              notifications.map((n) => (
                <tr key={n.id}>
                  <td className="py-3 px-3 font-medium text-white">{n.title}</td>
                  <td className="py-3 px-3 max-w-[260px] truncate text-[#d1cbe6]">{n.body}</td>
                  <td className="py-3 px-3 tabular-nums text-[#9a92b8]">
                    {new Date(n.createdAtMs).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => void onDelete(n.id).then((r) => r.ok && onToast('Notification deleted'))}
                      className="px-3 py-1.5 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
