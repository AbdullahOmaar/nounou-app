import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Sheet } from '../../components/ui/Sheet'
import { TextArea } from '../../components/ui/form'
import { useT } from '../../i18n'
import * as api from './api'

interface MessagesButtonProps {
  token: string
}

export function MessagesButton({ token }: MessagesButtonProps) {
  const t = useT()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const thread = useQuery({
    queryKey: ['portal-messages', token],
    queryFn: () => api.fetchPortalMessages(token),
    enabled: open,
    retry: false,
  })
  const send = useMutation({
    mutationFn: () => api.sendPortalMessage(token, draft),
    onSuccess: () => {
      setDraft('')
      qc.invalidateQueries({ queryKey: ['portal-messages', token] })
    },
  })
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label={t('portal.messagesTitle')}
        onClick={() => setOpen(true)}
      >
        <MessageCircle size={20} />
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('portal.messagesTitle')}
      >
        <div className="flex flex-col gap-2">
          {(thread.data ?? []).length === 0 && (
            <p className="type-secondary text-muted">{t('portal.messagesEmpty')}</p>
          )}
          {(thread.data ?? []).map((m) => (
            <div
              key={m.id}
              className={
                m.sender === 'guardian'
                  ? 'self-start max-w-[85%]'
                  : 'self-end max-w-[85%]'
              }
            >
              <Card className={m.sender === 'guardian' ? 'py-2 bg-primary-soft' : 'py-2 bg-soft'}>
                <p className="type-body whitespace-pre-wrap">{m.body}</p>
                <span className="type-badge text-muted">
                  {m.created_at.slice(0, 16).replace('T', ' ')}
                </span>
              </Card>
            </div>
          ))}
          <TextArea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('portal.messagesPlaceholder')}
            rows={3}
          />
          <Button disabled={!draft.trim() || send.isPending} onClick={() => send.mutate()}>
            {t('portal.messagesSend')}
          </Button>
        </div>
      </Sheet>
    </>
  )
}
