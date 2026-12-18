/**
 * Stockfish Worker UCI 래퍼 (plan.md 11.6).
 * 대국 화면에 들어갈 때만 만들어지며, 한 번에 한 요청(bestMove)만 처리한다.
 */
import type { EngineLevel } from './levels'

/** Worker 와 같은 모양의 최소 인터페이스 (테스트에서 가짜 Worker 를 넣기 위함) */
export interface EngineWorker {
  postMessage(message: string): void
  terminate(): void
  onmessage: ((event: MessageEvent<string>) => void) | null
}

/** 엔진이 고른 수 (UCI: e2e4, e7e8q) */
export interface EngineMove {
  from: string
  to: string
  promotion?: string
}

/** 배포 경로의 엔진 파일 (vite.config.ts 의 stockfishEngine 플러그인이 내보냄) */
export const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`

/**
 * UCI 엔진 래퍼
 */
export class StockfishEngine {
  private readonly worker: EngineWorker
  private listeners: ((line: string) => void)[] = []
  private ready: Promise<void>

  /** @param createWorker Worker 생성 함수 (기본: 배포된 Stockfish) */
  constructor(createWorker: () => EngineWorker = () => new Worker(ENGINE_URL) as unknown as EngineWorker) {
    this.worker = createWorker()
    this.worker.onmessage = (event) => {
      for (const line of String(event.data).split('\n')) for (const listener of [...this.listeners]) listener(line)
    }
    this.ready = this.handshake()
  }

  /** uci → uciok, isready → readyok */
  private async handshake(): Promise<void> {
    await this.request('uci', (line) => line === 'uciok')
    await this.request('isready', (line) => line === 'readyok')
  }

  /** 명령을 보내고 조건에 맞는 줄이 올 때까지 기다린다 */
  private request(command: string, done: (line: string) => boolean): Promise<string> {
    return new Promise((resolve) => {
      const listener = (line: string) => {
        if (!done(line)) return
        this.listeners = this.listeners.filter((l) => l !== listener)
        resolve(line)
      }
      this.listeners.push(listener)
      this.worker.postMessage(command)
    })
  }

  /** 엔진 준비 완료까지 대기 */
  whenReady(): Promise<void> {
    return this.ready
  }

  /** 새 대국 시작 (해시 초기화) */
  async newGame(): Promise<void> {
    await this.ready
    this.worker.postMessage('ucinewgame')
    await this.request('isready', (line) => line === 'readyok')
  }

  /**
   * 위치에서 엔진의 수를 구한다.
   * @param fen 지금 위치 (엔진 차례)
   * @param level 난이도 설정
   * @returns 엔진의 수, 둘 수 없으면(메이트·스테일메이트) undefined
   */
  async bestMove(fen: string, level: EngineLevel): Promise<EngineMove | undefined> {
    await this.ready
    this.worker.postMessage(`setoption name Skill Level value ${level.skill}`)
    this.worker.postMessage(`position fen ${fen}`)
    const go = `go movetime ${level.movetimeMs}${level.depth ? ` depth ${level.depth}` : ''}`
    const line = await this.request(go, (l) => l.startsWith('bestmove'))
    return parseBestMove(line)
  }

  /** 진행 중인 생각을 멈춘다 (되돌리기·새 대국 시) */
  stop(): void {
    this.worker.postMessage('stop')
  }

  /** Worker 종료 */
  dispose(): void {
    this.listeners = []
    this.worker.terminate()
  }
}

/**
 * "bestmove e7e8q ponder ..." 를 읽는다.
 * @returns 수, "(none)" 이면 undefined
 */
export function parseBestMove(line: string): EngineMove | undefined {
  const uci = line.split(/\s+/)[1]
  if (!uci || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return undefined
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
}
