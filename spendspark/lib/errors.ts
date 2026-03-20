import { NextResponse } from 'next/server'

export function errorResponse(
  code: string,
  message: string,
  status: number,
  field?: string
) {
  return NextResponse.json(
    { error: { code, message, ...(field ? { field } : {}) }, status },
    { status }
  )
}

export const errors = {
  unauthorized: () => errorResponse('UNAUTHORIZED', 'Authentication required. Please sign in.', 401),
  forbidden: () => errorResponse('FORBIDDEN', 'You do not have permission to access this resource.', 403),
  notFound: (resource = 'Resource') => errorResponse('NOT_FOUND', `${resource} not found.`, 404),
  conflict: (message: string) => errorResponse('CONFLICT', message, 409),
  validation: (message: string, field?: string) => errorResponse('VALIDATION_ERROR', message, 422, field),
  internal: () => errorResponse('INTERNAL_ERROR', 'An unexpected error occurred.', 500),
  badRequest: (message: string) => errorResponse('BAD_REQUEST', message, 400),
  rateLimited: () => errorResponse('RATE_LIMITED', 'Too many requests. Please wait before trying again.', 429),
}
