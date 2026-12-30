import type {
  IdentityStatus,
  LocationStatus,
  MemberStatus,
  OverrideEffect,
  RoleKey,
  StaffStatus,
  TrainingMode,
} from './enums'
import type { PermissionKey } from './permissions'

export type HealthDto = {
  status: 'ok' | 'degraded'
  service: string
  version: string
  timestamp: string
  database: {
    status: 'up' | 'down'
  }
}

export type PublicBranchDto = {
  id: string
  code: string
  name: string
  city: string
  address: string
  phone: string
  hours: Record<string, string>
  amenities: string[]
  isDemo: boolean
}

export type PublicMarketingLocationDto = {
  id: string
  slug: string
  name: string
  city: string
  region: string
  displayAddress: string
  lat: string
  lng: string
  locationStatus: LocationStatus
  hoursLabel: string
  amenitiesPreview: string[]
  imageUrl: string | null
  sortOrder: number
  operationalBranch: {
    id: string
    code: string
    name: string
  } | null
}

export type MemberProfileDto = {
  id: string
  memberNumber: string
  authUserId: string | null
  identityStatus: IdentityStatus
  email: string
  emailVerifiedAt: string | null
  phone: string | null
  fullName: string
  avatarUrl: string | null
  homeBranchId: string | null
  trainingMode: TrainingMode
  dateOfBirth: string | null
  emergencyContact: string | null
  status: MemberStatus
  marketingConsent: boolean
  createdAt: string
  updatedAt: string
}

export type StaffOverrideDto = {
  permissionKey: PermissionKey
  effect: OverrideEffect
  reason: string
  updatedByStaffId: string | null
  updatedAt: string
}

export type RoleWithPermissionsDto = {
  id: string
  key: RoleKey | string
  label: string
  description: string
  isSystem: boolean
  permissions: PermissionKey[]
}

export type StaffProfileDto = {
  id: string
  authUserId: string
  email: string
  fullName: string
  phone: string | null
  defaultBranchId: string | null
  status: StaffStatus
  roles: Array<{ id: string; key: string; label: string }>
  overrides: StaffOverrideDto[]
  effectivePermissions: PermissionKey[]
  createdAt: string
  updatedAt: string
}

export type AuthMeDto = {
  authUserId: string
  email: string
  emailVerified: boolean
  member: MemberProfileDto | null
  staff: StaffProfileDto | null
  roles: string[]
  effectivePermissions: PermissionKey[]
}

export type ProvisionalGuestResultDto = {
  memberId: string
  memberNumber: string
  identityStatus: 'PROVISIONAL'
  reusedExisting: boolean
}
