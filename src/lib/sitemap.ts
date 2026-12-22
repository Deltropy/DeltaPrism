import { demo } from './preset'
import { STUDY_SLUGS } from './content/studies-meta'

export const DEMO_PATHS = [
  '/', '/news', '/news/archive', '/moments', '/products', '/product/deltarag', '/products/cli', '/product/argus', '/product/deltaseed', '/product/deltaprism',
  '/developers/studio', '/developers/cli', '/developers/argus', '/developers/seed', '/developers/prism', '/developers/feeds',
  '/experiments', '/changelog', '/organization', '/organization/members',
  ...STUDY_SLUGS.map(slug => '/experiments/' + slug),
] as const

export const BLANK_PATHS = ['/', '/news', '/news/archive', '/moments', '/organization/members'] as const

export function staticPaths() {
  return demo ? [...DEMO_PATHS] : [...BLANK_PATHS]
}
