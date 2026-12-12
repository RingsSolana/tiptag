import { useLocalSearchParams } from 'expo-router'

import { TagFeatureDetail } from '@/features/tag/tag-feature-detail'

export default function Tag() {
  const { index } = useLocalSearchParams<{ index: string }>()

  return <TagFeatureDetail index={Number(index)} />
}
