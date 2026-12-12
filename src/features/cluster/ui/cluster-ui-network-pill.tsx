import { NetworkPill } from '@/components/network-pill'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { sprNetwork } from '@/features/spr/data-access/spr-client'

export function ClusterUiNetworkPill() {
  const { cluster } = useAppCluster()

  return <NetworkPill network={sprNetwork(cluster.id)} />
}
