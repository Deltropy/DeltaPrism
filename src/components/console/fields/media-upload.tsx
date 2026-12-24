'use client'

import { TextField } from '@payloadcms/ui'
import type { ComponentProps } from 'react'

export function MediaAlt(props: ComponentProps<typeof TextField>) {
  return <TextField {...props} field={{ ...props.field, required: false }} />
}
