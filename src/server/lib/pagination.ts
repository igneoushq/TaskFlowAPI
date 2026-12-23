export interface PaginationParams {
  page: number
  limit: number
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export function getOffset({ page, limit }: PaginationParams): number {
  return (page - 1) * limit
}

export function buildPaginationMeta(
  { page, limit }: PaginationParams,
  total: number,
): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit)
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  }
}

export function parseSortParam<T extends string>(
  sort: string | undefined,
  allowedFields: readonly T[],
  fallbackField: T,
  fallbackDirection: 'asc' | 'desc' = 'desc',
): { field: T; direction: 'asc' | 'desc' } {
  if (!sort) {
    return { field: fallbackField, direction: fallbackDirection }
  }
  const direction: 'asc' | 'desc' = sort.startsWith('-') ? 'desc' : 'asc'
  const rawField = sort.startsWith('-') ? sort.slice(1) : sort
  if ((allowedFields as readonly string[]).includes(rawField)) {
    return { field: rawField as T, direction }
  }
  return { field: fallbackField, direction: fallbackDirection }
}
