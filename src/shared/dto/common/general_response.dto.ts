export class GeneralResponse<T> {
  status_code: number;
  detail: T;
  result: string;
  message?: string;
}
