export type FieldValidationError = {
  field: string;
  message: string;
};

export type ApiErrorDetail = string | FieldValidationError;

export type ApiSuccessResponse<T> = {
  success: true;
  data: T;
};

export type ApiPaginatedSuccessResponse<T> = {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ApiFailureResponse = {
  success: false;
  message: string;
  errors?: ApiErrorDetail[];
};

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiFailureResponse;

const NETWORK_ERROR_MESSAGE =
  "Unable to reach the server. Check your connection and try again.";

export class ApiError extends Error {
  readonly statusCode: number;
  readonly errors: ApiErrorDetail[];

  constructor(message: string, statusCode: number, errors: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
  }

  getFieldErrors(): Record<string, string> {
    const fieldErrors: Record<string, string> = {};

    for (const error of this.errors) {
      if (typeof error === "object" && error.field && error.field !== "unknown") {
        fieldErrors[error.field] = error.message;
      }
    }

    return fieldErrors;
  }
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.statusCode === 0) {
      return NETWORK_ERROR_MESSAGE;
    }

    if (err.message) {
      return err.message;
    }
  }

  return fallback;
}

type QueryParamValue = string | number | undefined;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, QueryParamValue>;
};

function appendQueryParams(
  target: URLSearchParams,
  params?: Record<string, QueryParamValue>,
): void {
  if (!params) {
    return;
  }

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      target.set(key, String(value));
    }
  }
}

function buildUrl(path: string, params?: Record<string, QueryParamValue>): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    const url = new URL(path);
    appendQueryParams(url.searchParams, params);
    return url.toString();
  }

  const searchParams = new URLSearchParams();
  appendQueryParams(searchParams, params);

  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

function isApiFailureResponse(payload: unknown): payload is ApiFailureResponse {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    payload.success === false
  );
}

function isApiSuccessResponse<T>(payload: unknown): payload is ApiSuccessResponse<T> {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    payload.success === true &&
    "data" in payload
  );
}

function isApiPaginatedSuccessResponse<T>(
  payload: unknown,
): payload is ApiPaginatedSuccessResponse<T> {
  return (
    isApiSuccessResponse<T[]>(payload) &&
    "pagination" in payload &&
    typeof payload.pagination === "object" &&
    payload.pagination !== null
  );
}

function throwApiError(response: Response, payload: unknown): never {
  if (isApiFailureResponse(payload)) {
    throw new ApiError(payload.message, response.status, payload.errors ?? []);
  }

  const message =
    response.status >= 500
      ? "Something went wrong on the server. Please try again."
      : "Something went wrong. Please try again.";

  throw new ApiError(message, response.status);
}

async function executeRequest(
  path: string,
  options: RequestOptions = {},
): Promise<unknown> {
  const { method = "GET", body, params } = options;
  const url = buildUrl(path, params);

  const headers: HeadersInit = {
    Accept: "application/json",
  };

  const init: RequestInit = {
    method,
    headers,
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let response: Response;

  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    throwApiError(response, payload);
  }

  return payload;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const payload = await executeRequest(path, options);

  if (payload === undefined) {
    return undefined as T;
  }

  if (isApiSuccessResponse<T>(payload)) {
    return payload.data;
  }

  throw new ApiError("Unexpected API response format", 200);
}

export async function requestPaginated<T>(
  path: string,
  options: RequestOptions = {},
): Promise<{ items: T[]; pagination: ApiPaginatedSuccessResponse<T>["pagination"] }> {
  const payload = await executeRequest(path, options);

  if (isApiPaginatedSuccessResponse<T>(payload)) {
    return {
      items: payload.data,
      pagination: payload.pagination,
    };
  }

  if (isApiSuccessResponse<T[]>(payload)) {
    const items = payload.data;
    return {
      items,
      pagination: {
        page: 1,
        limit: items.length,
        total: items.length,
        totalPages: items.length === 0 ? 0 : 1,
      },
    };
  }

  throw new ApiError("Unexpected API response format", 200);
}
