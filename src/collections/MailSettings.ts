import type { GlobalConfig, Access } from 'payload'
import { seal } from '../lib/vault/git'

const manage: Access = ({ req }) => req.user?.role === 'admin' || req.user?.id === 1

export const MailSettings: GlobalConfig = {
  slug: 'mail-settings',
  label: { zh: '邮件推送', en: 'Email & SMTP' },
  admin: {
    group: { zh: '设置', en: 'Settings' },
    description: {
      zh: '启用后发送欢迎邮件，发布文章时可单独选择是否推送。请先在「站点设置」中填写公网地址。',
      en: 'Enables welcome emails and optional publication notifications. Set Public Site URL in Site Settings first.',
    },
  },
  access: { read: manage, update: manage },
  fields: [
    { type: 'checkbox', name: 'enabled', label: { zh: '启用邮件服务', en: 'Enable Email' } },
    { type: 'text', name: 'host', label: { zh: 'SMTP 主机', en: 'SMTP Host' } },
    { type: 'number', name: 'port', label: { zh: '端口', en: 'Port' }, min: 1, max: 65535, defaultValue: 587 },
    { type: 'checkbox', name: 'secure', label: { zh: '使用 TLS（465）；关闭则使用 STARTTLS（587）', en: 'Use TLS (465); leave off for STARTTLS (587)' } },
    { type: 'text', name: 'username', label: { zh: '账号', en: 'Username' } },
    {
      type: 'text',
      name: 'password',
      label: { zh: '密码 / 授权码（留空保留原值）', en: 'Password / App Token (blank keeps current)' },
      virtual: true,
      admin: { readOnly: false, components: { Field: '/components/console/fields/smtp-password#SmtpPassword' } },
      hooks: { afterRead: [() => ''] },
    },
    { type: 'text', name: 'credential', hidden: true, access: { read: () => false } },
    { type: 'email', name: 'sender', label: { zh: '发件邮箱', en: 'From Address' } },
    {
      type: 'text',
      name: 'senderName',
      label: { zh: '发件人名称', en: 'From Name' },
      admin: {
        description: {
          zh: '可选，显示在收件人列表中；留空仅显示邮箱地址。',
          en: 'Optional display name shown to recipients.',
        },
      },
    },
    { type: 'checkbox', name: 'notify', label: { zh: '允许编辑在发布时通知订阅者', en: 'Allow per-post subscriber notifications' }, defaultValue: true },
    { type: 'ui', name: 'test', admin: { components: { Field: '/components/console/fields/smtp-test#SmtpTest' } } },
  ],
  hooks: { beforeChange: [({ data, originalDoc }) => {
    const next = { ...originalDoc, ...data }
    const binding = [next.host, next.port, next.username, next.secure].join('|')
    const old = [originalDoc?.host, originalDoc?.port, originalDoc?.username, originalDoc?.secure].join('|')
    if (typeof data.senderName === 'string') data.senderName = data.senderName.trim()
    delete data.credential
    if (data.password) data.credential = seal(data.password, 0, 'smtp:' + binding)
    else if (old !== binding) data.credential = null
    delete data.password
    return data
  }] },
}
