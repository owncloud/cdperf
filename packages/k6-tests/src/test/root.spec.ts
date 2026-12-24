import { expect, test, vi } from 'vitest'

import { TestRootType } from '@/values'

import { deleteTestRoot, getTestRoot } from './root'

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

test.each([
  {
    name: 'directory: deletes the test folder inside the personal drive',
    resourceType: TestRootType.directory,
    drivesFound: true,
    expected: {
      deleteResource: [[{ root: 'personal-id', resourcePath: 'any-resource' }]],
      deactivateDrive: [],
      deleteDrive: []
    }
  },
  {
    name: 'space: deactivates and deletes the project drive',
    resourceType: TestRootType.space,
    drivesFound: true,
    expected: {
      deleteResource: [],
      deactivateDrive: [[{ driveId: 'project-id' }]],
      deleteDrive: [[{ driveId: 'project-id' }]]
    }
  },
  {
    name: 'directory: deletes nothing when no personal drive is found',
    resourceType: TestRootType.directory,
    drivesFound: false,
    expected: { deleteResource: [], deactivateDrive: [], deleteDrive: [] }
  },
  {
    name: 'space: deletes nothing when no project drive is found',
    resourceType: TestRootType.space,
    drivesFound: false,
    expected: { deleteResource: [], deactivateDrive: [], deleteDrive: [] }
  }
])('deleteTestRoot, $name', async ({ resourceType, drivesFound, expected }) => {
  const userLogin = 'any-user'
  const resourceName = 'any-resource'
  const drives = [
    { driveAlias: `project/${resourceName}`, id: 'project-id' },
    { driveAlias: `mountpoint/${resourceName}`, id: 'mountpoint-id' },
    { driveAlias: `personal/${userLogin}`, id: 'personal-id' }
  ]
  const client = {
    me: {
      getMyDrives: () => {
        return { body: { value: drivesFound ? drives : [] } }
      }
    },
    resource: { deleteResource: vi.fn() },
    drive: { deactivateDrive: vi.fn(), deleteDrive: vi.fn() }
  } as any

  await deleteTestRoot({ client, userLogin, resourceName, resourceType })

  expect(client.resource.deleteResource.mock.calls).toEqual(expected.deleteResource)
  expect(client.drive.deactivateDrive.mock.calls).toEqual(expected.deactivateDrive)
  expect(client.drive.deleteDrive.mock.calls).toEqual(expected.deleteDrive)
})
