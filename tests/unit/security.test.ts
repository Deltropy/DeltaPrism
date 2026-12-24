import { describe,expect,it } from 'vitest'
import { authenticator,backupCodes,backupHash,stepFor } from '../../src/lib/security/factors'

describe('account factors',()=>{
  it('matches the six-digit suffix of RFC 6238 Appendix B and accepts only adjacent steps',()=>{
    const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
    expect(authenticator(secret,'account').generate({timestamp:59000})).toBe('287082')
    expect(stepFor(secret,'287082',59000)).toBe(1)
    expect(stepFor(secret,'287082',60000)).toBe(1)
    expect(stepFor(secret,'287082',90000)).toBeNull()
    expect(stepFor(secret,'94287082',59000)).toBeNull()
  })
  it('normalizes recovery code groups without storing the original',()=>{
    const codes=backupCodes()
    expect(new Set(codes).size).toBe(10)
    for(const code of codes){
      expect(backupHash(code)).toMatch(/^[a-f0-9]{64}$/)
      expect(backupHash(code)).toBe(backupHash(code.toUpperCase().replaceAll('-',' ')))
    }
  })
})
