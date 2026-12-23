'use client'

import { useField, useTranslation } from '@payloadcms/ui'

export function SmtpPassword({ path, readOnly }: { path: string; readOnly?: boolean }) {
  const { value, setValue } = useField<string>({ path })
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  return (
    <div className="field-type text">
      <label className="field-label" htmlFor="smtp-credential-input">
        {zh ? '密码 / 授权码（留空保留原值）' : 'Password / App Token (leave blank to keep current)'}
      </label>
      <input
        id="smtp-credential-input"
        type="password"
        autoComplete="new-password"
        value={value || ''}
        onChange={event => setValue(event.target.value)}
        readOnly={readOnly}
        style={{
          boxSizing: 'border-box',
          width: '100%',
          padding: '10px 12px',
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: '8px',
          background: 'var(--theme-input-bg)',
        }}
      />
    </div>
  )
}
