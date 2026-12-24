import { expect,test } from 'vitest'
import { postFields } from '../../src/lib/console-post-fields'

test('omitted publication fields are preserved, explicit clears and author order survive',()=>{
  expect(postFields({title:'only'})).toEqual({})
  expect(postFields({authors:[3,2,3],author:' wwj ',cover:null,aliases:[],readingMinutes:8}))
    .toEqual({authors:[3,2],author:'wwj',cover:null,aliases:[],readingMinutes:8})
})

test('empty reading time estimates the longer language and invalid metadata is rejected',()=>{
  expect(postFields({readingMinutes:null,markdownEn:'short',markdownZh:'字'.repeat(1200)}).readingMinutes).toBe(3)
  for(const invalid of [{authors:[-1]},{cover:0},{readingMinutes:1.5},{coverStyle:'invalid'}]){
    expect(()=>postFields(invalid)).toThrow()
  }
})
