import { readFileSync } from 'node:fs'

export function readDist(path: string): string {
  return readFileSync(`dist/${path}`, 'utf8')
}
