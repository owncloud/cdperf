import { expect, test } from 'vitest'

import { TestRootType } from '@/values'

import { getTestRoot } from './root'

test.each([
  {
    v: {
      resourceType: TestRootType.space,
      userLogin: 'any-user',
      resourceName: 'any-resource',
      isOwner: false
    },
    expected: { root: 'project-id', path: '' }
  },
  {
    v: {
      resourceType: TestRootType.directory,
      userLogin: 'any-user',
      resourceName: 'any-resource',
      isOwner: false
    },
    expected: { root: 'mountpoint-id', path: '' }
  },
  {
    v: {
      resourceType: TestRootType.directory,
      userLogin: 'any-user',
      resourceName: 'any-resource',
      isOwner: true
    },
    expected: { root: 'personal-id', path: 'any-resource' }
  }
])('getTestRoot($v)', async ({ v: { resourceType, isOwner, resourceName, userLogin }, expected }) => {
  const client = {
    me: {
      getMyDrives: () => {
        return {
          body: {
            value: [
              {
                driveAlias: `project/${resourceName}`,
                id: 'project-id'
              },
              {
                driveAlias: `mountpoint/${resourceName}`,
                id: 'mountpoint-id'
              },
              {
                driveAlias: `personal/${userLogin}`,
                id: 'personal-id'
              }
            ]
          }
        }
      }
    }
  } as any

  const rp = await getTestRoot({
    client,
    resourceType,
    isOwner,
    userLogin,
    resourceName
  })

  expect(rp).toMatchObject(expected)
})
