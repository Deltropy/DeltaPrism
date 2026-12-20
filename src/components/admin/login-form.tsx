'use client'

import React from 'react'
import {
  CheckboxField,
  EmailField,
  Form,
  FormSubmit,
  Link,
  PasswordField,
  useAuth,
  useConfig,
  useTranslation,
} from '@payloadcms/ui'
import { email as validateEmail, formatAdminURL } from 'payload/shared'

export function AdminLoginForm({ redirect }: { redirect: string }) {
  const { config } = useConfig()
  const { t, i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const { setUser } = useAuth()
  const { admin: adminRoute } = config.routes
  const forgotRoute = config.admin.routes.forgot

  return (
    <Form
      action="/api/admin-login"
      method="POST"
      className="login__form"
      disableSuccessStatus
      waitForAutocomplete
      redirect={redirect}
      onSuccess={(data) => setUser(data as Parameters<typeof setUser>[0])}
    >
      <div className="login__form__inputWrap">
        <EmailField
          path="email"
          field={{
            name: 'email',
            type: 'email',
            label: t('general:email'),
            required: true,
            admin: { autoComplete: 'email' },
          }}
          validate={validateEmail}
        />
        <PasswordField
          path="password"
          field={{
            name: 'password',
            label: t('general:password'),
            required: true,
          }}
        />
      </div>
      <CheckboxField
        path="remember"
        field={{
          name: 'remember',
          type: 'checkbox',
          label: zh ? '保持登录（30 天）' : 'Keep me signed in (30 days)',
          admin: {
            description: zh ? '勾选后，此浏览器将保持登录 30 天。' : 'Stay signed in on this browser for 30 days.',
          },
        }}
      />
      <Link href={formatAdminURL({ adminRoute, path: forgotRoute })} prefetch={false}>
        {t('authentication:forgotPasswordQuestion')}
      </Link>
      <FormSubmit size="large">
        {t('authentication:login')}
      </FormSubmit>
    </Form>
  )
}
