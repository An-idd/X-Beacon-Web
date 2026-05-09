export class ApiError extends Error {
  status: number
  code: string | null
  type: string | null

  constructor(status: number, message: string, code: string | null = null, type: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.type = type
  }

  get isAuth(): boolean {
    return this.status === 401
  }

  get isForbidden(): boolean {
    return this.status === 403
  }

  get isServer(): boolean {
    return this.status >= 500
  }
}
