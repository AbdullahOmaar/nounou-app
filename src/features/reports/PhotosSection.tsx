import { useRef, useState } from 'react'
import { Camera, Download, Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Chip, ChipRow, Field, TextInput } from '../../components/ui/form'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { LoadingState } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import { listDayChildren } from '../classday/api'
import * as api from './api'
import { enqueuePhoto } from './offlineQueue'
import { MAX_PHOTO_BYTES } from './photoUtils'
import { makeStopFlag, type StopFlag } from '../../lib/bulk'

export function PhotosSection({
  nurseryId,
  classDayId,
  actorId,
  canPhotos,
  cap,
  dayChildren,
  photos,
  photosLoading,
  onChanged,
}: {
  nurseryId: string
  classDayId: string
  actorId: string | null
  canPhotos: boolean
  cap: number | null
  dayChildren: Awaited<ReturnType<typeof listDayChildren>>
  photos: Awaited<ReturnType<typeof api.listPhotosForDay>>
  photosLoading: boolean
  onChanged: () => void
}) {
  const t = useT()
  const showToast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const uploadStopRef = useRef<StopFlag>(makeStopFlag())
  const [files, setFiles] = useState<File[]>([])
  const [tagged, setTagged] = useState<Set<string>>(new Set())
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<(typeof photos)[number] | null>(null)
  const [failedPhotos, setFailedPhotos] = useState<Set<string>>(new Set())

  async function handleUpload() {
    if (files.length === 0) return
    setUploading(true)
    try {
      // X3 (3A-378): دفاع ثانٍ بعد تعطيل الشريحة — لو تغيّرت الموافقة
      // بعد تحميل الصفحة، الرفع يترفض قبل أي تخزين أو ربط.
      const blocked = dayChildren.find(
        (d) => tagged.has(d.child.id) && !d.child.photo_consent,
      )
      if (blocked) {
        showToast(
          t('reports.uploadNoConsent', { name: blocked.child.full_name }),
          'error',
        )
        return
      }
      // W3 (3A-374): سقف حجم صارم قبل أي رفع — رسالة ودية باسم الملف
      const tooBig = files.find((f) => f.size > MAX_PHOTO_BYTES)
      if (tooBig) {
        showToast(t('reports.photoTooLarge', { name: tooBig.name, max: 8 }), 'error')
        setUploading(false)
        return
      }
      if (cap !== null) {
        for (const childId of tagged) {
          const count = await api.countChildPhotosToday(childId, classDayId)
          if (count + files.length > cap) {
            showToast(t('reports.dailyCapReached', { cap }), 'error')
            setUploading(false)
            return
          }
        }
      }
      await api.uploadPhotos(
        nurseryId,
        classDayId,
        actorId,
        files,
        [...tagged],
        caption.trim() || null,
      )
      showToast(t('reports.uploadedOk', { count: files.length }))
      setFiles([])
      setTagged(new Set())
      setCaption('')
      onChanged()
    } catch (err) {
      const offline =
        !navigator.onLine ||
        (err instanceof Error && /failed to fetch|network/i.test(err.message))
      if (offline) {
        for (const f of files) {
          await enqueuePhoto({
            nurseryId,
            classDayId,
            childIds: [...tagged],
            caption: caption.trim() || null,
            actorId,
            blob: f,
          })
        }
        showToast(t('reports.savedOffline'))
        setFiles([])
        setTagged(new Set())
        setCaption('')
        onChanged()
      } else {
        showToast(t('common.errorGeneric'), 'error')
      }
    } finally {
      setUploading(false)
    }
  }

  const [exporting, setExporting] = useState(false)

  async function handleExport() {
    setExporting(true)
    try {
      const { blob, count } = await api.downloadDayPhotosZip(classDayId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nounou-photos-${classDayId.slice(0, 8)}.zip`
      a.click()
      URL.revokeObjectURL(url)
      showToast(t('reports.exportedPhotos', { count }))
    } catch {
      showToast(t('common.errorGeneric'), 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <section>
      <h2 className="type-section mb-2">{t('reports.photos')}</h2>
      {photos.length > 0 && (
        <Button
          variant="soft"
          full
          className="mb-3"
          disabled={exporting}
          onClick={() => void handleExport()}
        >
          <Download size={18} />
          {exporting ? t('reports.exportingPhotos') : t('reports.exportPhotos')}
        </Button>
      )}
      {canPhotos && (
        <Card className="mb-3">
          <p className="type-badge text-muted mb-2">{t('reports.addPhotosHint')}</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={(e) => setFiles([...(e.target.files ?? [])])}
          />
          <Button variant="soft" full onClick={() => fileRef.current?.click()}>
            <Camera size={18} />
            {t('reports.addPhotos')}
            {files.length > 0 ? ` (${files.length})` : ''}
          </Button>
          {files.length > 0 && (
            <div className="mt-3 flex flex-col gap-3">
              <Field label={t('reports.tagChildren')}>
                <ChipRow>
                  {dayChildren.map((d) => (
                    <Chip
                      key={d.child.id}
                      active={tagged.has(d.child.id)}
                      disabled={!d.child.photo_consent}
                      onClick={() => {
                        const next = new Set(tagged)
                        if (next.has(d.child.id)) next.delete(d.child.id)
                        else next.add(d.child.id)
                        setTagged(next)
                      }}
                    >
                      {d.child.full_name}
                      {!d.child.photo_consent ? ` (${t('reports.noConsent')})` : ''}
                    </Chip>
                  ))}
                </ChipRow>
              </Field>
              <Field label={t('reports.photoCaption')}>
                <TextInput
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </Field>
              <div className="flex gap-2">
                <Button onClick={handleUpload} disabled={uploading} full>
                  {uploading ? t('reports.uploading') : t('reports.uploadNow')}
                </Button>
                {uploading && (
                  <Button variant="soft" onClick={() => uploadStopRef.current.stop()}>
                    {t('common.stop')}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
      {photosLoading ? (
        <LoadingState />
      ) : photos.length === 0 ? (
        <p className="type-secondary text-muted">{t('reports.noPhotosYet')}</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <div key={p.id} className="relative">
              {p.url && !failedPhotos.has(p.id) ? (
                <img
                  src={p.url}
                  alt={p.caption ?? ''}
                  className="w-full aspect-square object-cover rounded-2xl"
                  loading="lazy"
                  onError={() =>
                    setFailedPhotos((prev) => new Set(prev).add(p.id))
                  }
                />
              ) : (
                <div className="w-full aspect-square rounded-2xl bg-soft flex items-center justify-center px-2">
                  <span className="type-badge text-muted text-center">
                    {t('reports.photoLoadFailed')}
                  </span>
                </div>
              )}
              {canPhotos && (
                <button
                  className="absolute top-1 end-1 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer border-0 hover:bg-black/70 transition-colors"
                  aria-label={t('reports.deletePhoto')}
                  onClick={() => setDeleteTarget(p)}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <ConfirmSheet
        danger
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('reports.deletePhoto')}
        body={t('common.dangerConfirmTitle')}
        confirmLabel={t('common.delete')}
        onConfirm={async () => {
          if (deleteTarget) await api.deletePhoto(deleteTarget)
          setDeleteTarget(null)
          onChanged()
        }}
      />
    </section>
  )
}
