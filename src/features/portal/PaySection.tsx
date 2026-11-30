import { useState } from 'react'
import { useT } from '../../i18n'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Chip, ChipRow, Field, TextInput } from '../../components/ui/form'
import { formatMoney } from '../../lib/format'
import type { PaymentMethod } from '../../types/database'
import * as api from './api'

export function PaySection({
  token,
  childId,
  balance,
  proofs,
  onSent,
}: {
  token: string
  childId: string
  balance: number
  proofs: api.PortalChildDay['proofs']
  onSent: () => void
}) {
  const t = useT()
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<Exclude<PaymentMethod, 'cash'>>('instapay')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pending = proofs.find((p) => p.proof_status === 'pending')
  const rejected = proofs.find((p) => p.proof_status === 'rejected')

  async function handleSubmit() {
    setError(null)
    const value = parseFloat(amount)
    if (!value || value <= 0 || !file) {
      setError(t('common.errorGeneric'))
      return
    }
    setBusy(true)
    try {
      await api.submitPortalPayment(token, childId, value, method, file)
      setSent(true)
      setFile(null)
      setAmount('')
      onSent()
    } catch {
      setError(t('common.errorGeneric'))
    } finally {
      setBusy(false)
    }
  }

  if (balance <= 0 && !pending && !rejected) return null

  return (
    <Card className="flex flex-col gap-3">
      <div className="type-section">{t('portal.payTitle')}</div>
      {pending && (
        <p className="type-secondary text-good-text bg-good-soft rounded-xl px-3 py-2">
          {t('portal.payPending')} — {formatMoney(pending.amount)}
        </p>
      )}
      {rejected && (
        <p className="type-secondary text-bad-text bg-bad-soft rounded-xl px-3 py-2">
          {t('portal.payRejected', { reason: rejected.rejection_reason ?? '' })}
        </p>
      )}
      {sent && (
        <p className="type-secondary text-good-text bg-good-soft rounded-xl px-3 py-2">
          {t('portal.paySent')}
        </p>
      )}
      <p className="type-badge text-muted">{t('portal.payHint')}</p>
      <Field label={t('portal.payAmount')}>
        <TextInput
          type="number"
          inputMode="decimal"
          value={amount}
          placeholder={balance > 0 ? String(balance) : ''}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>
      <Field label={t('portal.payMethod')}>
        <ChipRow>
          <Chip active={method === 'instapay'} onClick={() => setMethod('instapay')}>
            {t('invoices.methodInstapay')}
          </Chip>
          <Chip
            active={method === 'vodafone_cash'}
            onClick={() => setMethod('vodafone_cash')}
          >
            {t('invoices.methodVodafone')}
          </Chip>
          <Chip
            active={method === 'bank_transfer'}
            onClick={() => setMethod('bank_transfer')}
          >
            {t('invoices.methodBank')}
          </Chip>
        </ChipRow>
      </Field>
      <Field label={t('invoices.proofRequired')}>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="type-secondary py-2 min-h-[44px] block"
        />
      </Field>
      {error && <p className="type-secondary text-bad-text">{error}</p>}
      <Button onClick={handleSubmit} disabled={busy || !file} full>
        {t('portal.paySubmit')}
      </Button>
    </Card>
  )
}
