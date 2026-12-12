import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'

import type { SprNetwork } from '@/features/spr/data-access/spr-client'

// Only the labels live here. A tag's keys come from the wallet signature and its index, so losing
// this list loses no money: tags made again after a reinstall get the same indexes, and their tips.
export interface StoredTag {
  amounts: number[]
  createdAt: number
  currency: string
  index: number
  name: string
  // Removed tags stay listed here so their index is never handed out again.
  removedAt?: number
}

const storage = createMMKV({ id: 'tiptag-tags' })
const STORAGE_KEY = 'tags'

type TagsByOwner = Record<string, StoredTag[]>

function load(): TagsByOwner {
  try {
    return JSON.parse(storage.getString(STORAGE_KEY) ?? '{}') as TagsByOwner
  } catch {
    return {}
  }
}

const $tags = atom<TagsByOwner>(load())

function save(next: TagsByOwner) {
  storage.set(STORAGE_KEY, JSON.stringify(next))
  $tags.set(next)
}

const ownerKey = (wallet: string, network: SprNetwork) => `${network}:${wallet}`

export function addTag(wallet: string, network: SprNetwork, tag: Omit<StoredTag, 'createdAt' | 'index'>) {
  const all = $tags.get()
  const key = ownerKey(wallet, network)
  const current = all[key] ?? []
  const index = current.reduce((max, item) => Math.max(max, item.index + 1), 0)
  const created: StoredTag = { ...tag, createdAt: Date.now(), index }

  save({ ...all, [key]: [...current, created] })
  return created
}

export function removeTag(wallet: string, network: SprNetwork, index: number) {
  const all = $tags.get()
  const key = ownerKey(wallet, network)

  save({
    ...all,
    [key]: (all[key] ?? []).map((tag) => (tag.index === index ? { ...tag, removedAt: Date.now() } : tag)),
  })
}

export function useTags(wallet: string | undefined, network: SprNetwork) {
  const all = useStore($tags)
  return wallet ? (all[ownerKey(wallet, network)] ?? []).filter((tag) => !tag.removedAt) : []
}
