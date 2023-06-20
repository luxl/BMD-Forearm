import { UserInfo } from '@schema/user-schema'
import { atomWithStorage, RESET } from 'jotai/utils'

export const userInfoAtom = atomWithStorage<UserInfo>('user', null)