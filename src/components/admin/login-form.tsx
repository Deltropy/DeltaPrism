'use client'

import React, { useState } from 'react'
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

const REGISTER_COPY = {
  zh: {
    signInTab: '账号登录',
    registerTab: '成员注册',
    intro: '注册后将创建成员账号并自动绑定公开成员资料，管理员可在后台管理权限与信息。',
    approvalNote: '当前已开启注册审批，提交后需等待管理员审核通过才能登录。',
    name: '姓名或署名',
    email: '邮箱',
    password: '密码（至少 8 位）',
    inviteCode: '邀请码',
    invitePlaceholder: '请输入注册邀请码',
    submit: '提交注册',
    sending: '提交中...',
    done: '注册成功，已创建成员账号与绑定资料。',
    donePending: '注册申请已提交，请等待管理员审批通过。',
    backToLogin: '返回登录',
    errors: {
      registration_closed: '当前未开放新成员注册。',
      invalid_name: '请输入 2 到 60 个字符的姓名或署名。',
      invalid_email: '请输入有效的邮箱地址。',
      weak_password: '密码长度需为 8 到 128 位。',
      invalid_invite: '邀请码无效。',
      email_taken: '该邮箱已注册。',
      registration_failed: '注册失败，请稍后重试。',
    } as Record<string, string>,
  },
  en: {
    signInTab: 'Sign in',
    registerTab: 'Member sign-up',
    intro: 'Creates a member account with a linked public profile that administrators can manage in the console.',
    approvalNote: 'Administrator approval is required before your account becomes active.',
    name: 'Name or byline',
    email: 'Email',
    password: 'Password (at least 8 characters)',
    inviteCode: 'Invite code',
    invitePlaceholder: 'Enter your invite code',
    submit: 'Create member account',
    sending: 'Submitting...',
    done: 'Registration succeeded. Your account and member profile are linked.',
    donePending: 'Registration submitted. Wait for an administrator to approve your account.',
    backToLogin: 'Back to sign in',
    errors: {
      registration_closed: 'New member registration is currently closed.',
      invalid_name: 'Enter a name between 2 and 60 characters.',
      invalid_email: 'Enter a valid email address.',
      weak_password: 'Password must be 8 to 128 characters.',
      invalid_invite: 'The invite code is not valid.',
      email_taken: 'This email is already registered.',
      registration_failed: 'Registration failed. Try again later.',
    } as Record<string, string>,
  },
}

export function AdminLoginForm({
  redirect,
  registrationOpen = false,
  requireInvite = false,
  requireApproval = false,
}: {
  redirect: string
  registrationOpen?: boolean
  requireInvite?: boolean
  requireApproval?: boolean
}) {
  const { config } = useConfig()
  const { t, i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const copy = zh ? REGISTER_COPY.zh : REGISTER_COPY.en
  const { setUser } = useAuth()
  const { admin: adminRoute } = config.routes
  const forgotRoute = config.admin.routes.forgot

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [pending, setPending] = useState(false)
  const [regStatus, setRegStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [regError, setRegError] = useState('')

  async function submitRegister(event: React.FormEvent) {
    event.preventDefault()
    setRegStatus('sending')
    setRegError('')
    try {
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, inviteCode }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setRegError(copy.errors[body.error as string] || copy.errors.registration_failed)
        setRegStatus('idle')
        return
      }
      setName('')
      setEmail('')
      setPassword('')
      setInviteCode('')
      setPending(Boolean(body.pending))
      setRegStatus('done')
    } catch {
      setRegError(copy.errors.registration_failed)
      setRegStatus('idle')
    }
  }

  return (
    <>
      {registrationOpen && (
        <div className="dp-login-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'dp-login-tab is-active' : 'dp-login-tab'}
            onClick={() => setMode('login')}
          >
            {copy.signInTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'dp-login-tab is-active' : 'dp-login-tab'}
            onClick={() => { setMode('register'); setRegError(''); setRegStatus('idle') }}
          >
            {copy.registerTab}
          </button>
        </div>
      )}

      {mode === 'register' && registrationOpen ? (
        <div className="dp-admin-register">
          <p className="dp-admin-register__intro">{copy.intro}</p>
          {requireApproval && <p className="dp-admin-register__note">{copy.approvalNote}</p>}
          {regStatus === 'done' ? (
            <div className="dp-admin-register__done" role="status">
              <p>{pending ? copy.donePending : copy.done}</p>
              <button
                type="button"
                className="dp-admin-register__btn"
                onClick={() => { setMode('login'); setRegStatus('idle') }}
              >
                {copy.backToLogin}
              </button>
            </div>
          ) : (
            <form onSubmit={submitRegister} className="dp-admin-register__form">
              <label className="dp-admin-register__field">
                <span>{copy.name}</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={60}
                  required
                  autoComplete="name"
                />
              </label>
              <label className="dp-admin-register__field">
                <span>{copy.email}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  required
                  autoComplete="email"
                />
              </label>
              <label className="dp-admin-register__field">
                <span>{copy.password}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </label>
              {requireInvite && (
                <label className="dp-admin-register__field">
                  <span>{copy.inviteCode}</span>
                  <input
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    maxLength={200}
                    required
                    autoComplete="off"
                    placeholder={copy.invitePlaceholder}
                  />
                </label>
              )}
              {regError && <p role="alert" className="dp-admin-register__error">{regError}</p>}
              <button type="submit" disabled={regStatus === 'sending'} className="dp-admin-register__btn">
                {regStatus === 'sending' ? copy.sending : copy.submit}
              </button>
            </form>
          )}
        </div>
      ) : (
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
      )}
    </>
  )
}
