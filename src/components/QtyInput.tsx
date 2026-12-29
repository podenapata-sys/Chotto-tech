import { MAX_QTY } from '../context/cart'
import { useI18n } from '../context/i18n'

export function QtyInput({ qty, onChange, label }: { qty: number; onChange: (n: number) => void; label: string }) {
  const { t } = useI18n()
  const btn = 'size-11 text-xl disabled:opacity-40'
  return (
    <div role="group" aria-label={label} className="flex w-max items-center border-2 border-line">
      <button type="button" className={btn} aria-label={t('product.less')} disabled={qty <= 1} onClick={() => onChange(qty - 1)}>−</button>
      <input className="h-11 w-14 bg-transparent text-center font-bold" aria-label={label} inputMode="numeric" value={qty}
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 1)} onFocus={(e) => e.target.select()} />
      <button type="button" className={btn} aria-label={t('product.more')} disabled={qty >= MAX_QTY} onClick={() => onChange(qty + 1)}>+</button>
    </div>
  )
}
