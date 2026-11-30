export type HandoverEntry = {
  id: string
  pickupPersons: { id: string; full_name: string }[]
}

export type SetEntryStatusArgs = {
  entryId: string
  status: 'done' | 'absent' | 'pending'
  handedTo?: string | null
  doorstep?: boolean
}
