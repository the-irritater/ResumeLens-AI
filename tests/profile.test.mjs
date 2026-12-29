import test from 'node:test'
import assert from 'node:assert/strict'
import {profileDetails} from '../web/profile.mjs'

test('use given and family initials without exposing a remote avatar or account ID',()=>{
 const profile=profileDetails({id:'not-for-display',email:'test@example.org',user_metadata:{
  full_name:'  Alex  Noor  Jones ',avatar_url:'https://example.org/pic'
 }})
 assert.deepEqual(profile,{name:'Alex Noor Jones',email:'test@example.org',initials:'AJ'})
})

test('keep Unicode initials and handle missing or malformed display fields',()=>{
 assert.equal(profileDetails({user_metadata:{name:'आशा शर्मा'}}).initials,'आश')
 assert.equal(profileDetails({user_metadata:{full_name:42,name:'Ana'}}).initials,'A')
 assert.equal(profileDetails({email:'alexa@example.org',user_metadata:{name:'  '}}).name,'alexa')
 assert.deepEqual(profileDetails({}),{name:'Google account',email:'',initials:'GA'})
})
