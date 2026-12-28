// 生成8位十六进制UUID
export function generateShort8Uuid() {
  return crypto
    .getRandomValues(new Uint8Array(4))
    .reduce((acc, byte) => acc + byte.toString(16).padStart(2, '0'), '')
    .slice(0, 8);
}
