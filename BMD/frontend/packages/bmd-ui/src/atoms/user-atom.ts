import { UserInfo } from '@schema/user-schema'
import { atomWithStorage } from 'jotai/utils'

export const userInfoAtom = atomWithStorage<UserInfo>('user', [])