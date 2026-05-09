import { request } from './client'

export interface Me {
  id: string
  id_preview: string
  label: string
  scopes: string[]
}

export function getMe() {
  return request<Me>('/admin/me')
}
