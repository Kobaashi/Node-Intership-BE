export interface PaginationResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
export interface QueryPagination {
  page: number;
  limit: number;
}
