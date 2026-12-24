import { checkFactor } from '../lib/security/factors'
import { audit,schema } from '../lib/security/audit'
import { APIError, type Access, type CollectionConfig } from 'payload'
import { admin, isAdminUser, isStaffUser, staff } from '../lib/access'

const createUser: Access = async ({ req }) => {
  if (isAdminUser(req.user)) return true
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: { zh: '账号', en: 'User' },
    plural: { zh: '账号', en: 'Users' },
  },
  auth: { useAPIKey: true },
  admin: {
    group: { zh: '组织', en: 'Organization' },
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role', 'approvalStatus'],
    description: {
      zh: '管理角色、成员注册审批与管理员 MCP API Key。',
      en: 'Manage user roles, registration approvals, and admin API keys for MCP.',
    },
  },
  access: {
    admin: ({ req }) => isStaffUser(req.user),
    read: staff,
    create: createUser,
    update: ({ req, id }) => Boolean(admin({ req }) || (req.user && String(req.user.id) === String(id))),
    delete: admin,
  },
  hooks: {
    beforeLogin: [({ user }) => {
      if (user.approvalStatus === 'pending') {
        throw new APIError('账户正在等待管理员审批，通过后才能登录。 / Your account is pending administrator approval.', 403)
      }
      if (user.approvalStatus === 'rejected') {
        throw new APIError('注册申请未通过管理员审批。 / Your registration was not approved.', 403)
      }
      return user
    },checkFactor],
    afterLogin:[async({user,req})=>{await audit(req.payload,Number(user.id),'login','success');return user}],
    afterDelete:[async({id,req})=>{
      await req.payload.db.pool.query(`DELETE FROM ${schema}.account_factors WHERE owner=$1`,[id])
      await req.payload.db.pool.query(`UPDATE ${schema}.personal_tokens SET revoked_at=now() WHERE owner=$1 AND revoked_at IS NULL`,[id])
    }],
    beforeChange: [async ({ data, req, operation }) => {
      if (operation !== 'create' || isAdminUser(req.user)) return data
      const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
      if (totalDocs === 0 && data.role !== 'member') return { ...data, role: 'admin' }
      return { ...data, role: 'member' }
    }],
    afterChange: [async ({ doc, req }) => {
      if (doc.role !== 'member') return doc
      if (doc.approvalStatus === 'pending' || doc.approvalStatus === 'rejected') return doc
      const existing = await req.payload.find({
        collection: 'members',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        req,
        where: { account: { equals: doc.id } },
      })
      if (existing.totalDocs === 0) {
        const fallback = typeof doc.email === 'string' ? doc.email.split('@')[0] : 'Member'
        await req.payload.create({
          collection: 'members',
          overrideAccess: true,
          req,
          data: {
            account: doc.id,
            name: typeof doc.name === 'string' && doc.name.trim() ? doc.name.trim() : fallback,
            listed: true,
          },
        })
      }
      return doc
    }],
  },
  fields: [
    {
      name: 'name',
      label: { zh: '姓名', en: 'Name' },
      type: 'text',
    },
    {
      name: 'role',
      label: { zh: '角色', en: 'Role' },
      type: 'select',
      defaultValue: 'editor',
      access: { update: ({ req }) => isAdminUser(req.user) },
      options: [
        { label: { zh: '管理员', en: 'Admin' }, value: 'admin' },
        { label: { zh: '编辑', en: 'Editor' }, value: 'editor' },
        { label: { zh: '成员', en: 'Member' }, value: 'member' },
      ],
    },
    {
      name: 'approvalStatus',
      type: 'select',
      label: { zh: '审批状态', en: 'Approval Status' },
      defaultValue: 'approved',
      access: { update: ({ req }) => isAdminUser(req.user) },
      options: [
        { label: { zh: '待审批', en: 'Pending' }, value: 'pending' },
        { label: { zh: '已通过', en: 'Approved' }, value: 'approved' },
        { label: { zh: '已拒绝', en: 'Rejected' }, value: 'rejected' },
      ],
      admin: {
        position: 'sidebar',
        description: {
          zh: '仅「已通过」账号可登录并生成公开成员资料。',
          en: 'Only approved accounts can sign in and receive a public member profile.',
        },
      },
    },
  ],
}
