export function ok<T>(data: T, message = '操作成功') {
  return { code: 200, message, data }
}

export function fail(message: string, code = 500) {
  return { code, message, data: null }
}
