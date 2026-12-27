import { REGIONS } from '../../lib/regions'
import { StripNav } from '../../ui/StripNav'

interface RegionNavProps {
  /** Position of the region on screen */
  current: number
  onGo: (region: number, byKeyboard: boolean) => void
}

export function RegionNav({ current, onGo }: RegionNavProps) {
  return <StripNav label="Ir a una región" places={REGIONS} current={current} onGo={onGo} />
}
