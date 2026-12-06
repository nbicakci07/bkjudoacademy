import React from 'react';
import { Percent, DollarSign, CreditCard, Info } from 'lucide-react';

interface CardCommissionSelectorProps {
  baseAmount: number;
  commissionType: 'percent' | 'fixed';
  commissionValue: number | string;
  onChangeType: (type: 'percent' | 'fixed') => void;
  onChangeValue: (value: number | string) => void;
  title?: string;
  subtitle?: string;
}

export const CardCommissionSelector: React.FC<CardCommissionSelectorProps> = ({
  baseAmount,
  commissionType,
  commissionValue,
  onChangeType,
  onChangeValue,
  title = 'Kredi Kartı Komisyonu / Kesintisi',
  subtitle = 'Komisyon tutarı Finans -> Giderler bölümüne otomatik gider olarak yazılır ve salon net kârından düşülür.',
}) => {
  const numericVal = commissionValue === '' ? 0 : Number(commissionValue);

  // Calculate commission in TL
  let commissionTL = 0;
  if (commissionType === 'percent') {
    commissionTL = baseAmount > 0 && numericVal > 0 ? Math.round(((baseAmount * numericVal) / 100) * 100) / 100 : 0;
  } else {
    commissionTL = numericVal > 0 ? numericVal : 0;
  }

  // Net received by gym
  const netAmount = Math.max(0, baseAmount - commissionTL);

  // Calculate equivalent
  let equivalentText = '';
  if (commissionType === 'percent' && baseAmount > 0 && numericVal > 0) {
    equivalentText = `${baseAmount.toLocaleString('tr-TR')} ₺ üzerinden %${numericVal} = ${commissionTL.toLocaleString('tr-TR')} ₺ kesinti`;
  } else if (commissionType === 'fixed' && baseAmount > 0 && numericVal > 0) {
    const effPct = Math.round((numericVal / baseAmount) * 100 * 10) / 10;
    equivalentText = `${numericVal.toLocaleString('tr-TR')} ₺ sabit kesinti (Efektif: %${effPct})`;
  }

  return (
    <div className="bg-slate-950/80 border border-amber-500/40 rounded-xl p-3 space-y-2.5 shadow-sm text-xs">
      <div className="flex items-center justify-between flex-wrap gap-1.5">
        <div className="flex items-center gap-1.5 font-bold text-amber-400">
          <CreditCard className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{title}</span>
        </div>

        {/* Seçici Anahtar: Yüzde (%) vs Sabit (₺) */}
        <div className="inline-flex p-0.5 bg-slate-900 border border-slate-700 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeType('percent')}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition flex items-center gap-1 cursor-pointer ${
              commissionType === 'percent'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Percent className="w-3 h-3" />
            <span>Yüzde (%)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeType('fixed')}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition flex items-center gap-1 cursor-pointer ${
              commissionType === 'fixed'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="font-mono font-bold">₺</span>
            <span>Sabit (TL)</span>
          </button>
        </div>
      </div>

      {/* Input Field & Quick Presets */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-[11px] font-semibold text-slate-300">
            {commissionType === 'percent' ? 'Komisyon Oranı (%)' : 'Sabit Komisyon Tutarı (₺)'}
          </label>
          {equivalentText && (
            <span className="text-[10px] text-amber-300/90 font-medium">
              {equivalentText}
            </span>
          )}
        </div>

        <div className="relative">
          <input
            type="number"
            min="0"
            step={commissionType === 'percent' ? '0.1' : '1'}
            placeholder={commissionType === 'percent' ? 'Örn: 2.5 veya 3' : 'Örn: 50 veya 100'}
            value={commissionValue === '' ? '' : commissionValue}
            onChange={(e) => onChangeValue(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full bg-slate-900 border border-amber-500/50 rounded-lg px-3 py-2 text-amber-300 font-bold focus:ring-2 focus:ring-amber-500 text-xs placeholder:text-slate-600"
          />
          <span className="absolute right-3 top-2 text-slate-500 font-bold text-xs pointer-events-none">
            {commissionType === 'percent' ? '%' : '₺'}
          </span>
        </div>

        {/* Hızlı Seçim Butonları (Presets) */}
        {commissionType === 'percent' ? (
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="text-[10px] text-slate-400">Hızlı Oran:</span>
            {[1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 5.0].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeValue(rate)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                  numericVal === rate
                    ? 'bg-amber-500/30 text-amber-300 border-amber-500/60 font-bold'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                %{rate}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="text-[10px] text-slate-400">Hızlı Tutar:</span>
            {[25, 50, 75, 100, 150, 200, 250].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onChangeValue(val)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                  numericVal === val
                    ? 'bg-amber-500/30 text-amber-300 border-amber-500/60 font-bold'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {val} ₺
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Net & Expense Summary Box */}
      <div className="bg-slate-900/90 rounded-lg p-2.5 border border-slate-800 flex items-center justify-between text-[11px] gap-2">
        <div>
          <span className="text-slate-400 block text-[10px]">Kesilecek Kart Komisyonu (Gider):</span>
          <span className="font-bold text-rose-400">
            -{commissionTL.toLocaleString('tr-TR')} ₺
          </span>
        </div>
        <div className="text-right">
          <span className="text-slate-400 block text-[10px]">Salona Geçecek Net Tahsilat:</span>
          <span className="font-bold text-emerald-400 text-xs">
            {netAmount.toLocaleString('tr-TR')} ₺
          </span>
        </div>
      </div>

      {subtitle && (
        <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-tight">
          <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
