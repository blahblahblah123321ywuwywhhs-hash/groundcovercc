import type { OhlcvCandle } from "@/lib/types";

export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface MacdPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

export function computeRsi(data: OhlcvCandle[], period = 14): IndicatorPoint[] {
  if (data.length <= period) return [];

  const points: IndicatorPoint[] = [];
  let avgGain = 0;
  let avgLoss = 0;

  for (let index = 1; index <= period; index += 1) {
    const change = data[index].close - data[index - 1].close;
    if (change >= 0) avgGain += change;
    else avgLoss += Math.abs(change);
  }

  avgGain /= period;
  avgLoss /= period;

  const firstRs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  points.push({ time: data[period].time, value: 100 - 100 / (1 + firstRs) });

  for (let index = period + 1; index < data.length; index += 1) {
    const change = data[index].close - data[index - 1].close;
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    points.push({ time: data[index].time, value: 100 - 100 / (1 + rs) });
  }

  return points;
}

export function computeEma(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const result: number[] = [values[0]];
  for (let index = 1; index < values.length; index += 1) {
    result.push(values[index] * k + result[index - 1] * (1 - k));
  }
  return result;
}

export function computeMacd(
  data: OhlcvCandle[],
  fast = 12,
  slow = 26,
  signalPeriod = 9,
): MacdPoint[] {
  if (data.length < slow + signalPeriod) return [];

  const closes = data.map((candle) => candle.close);
  const emaFast = computeEma(closes, fast);
  const emaSlow = computeEma(closes, slow);
  const macdLine: number[] = [];

  for (let index = 0; index < closes.length; index += 1) {
    macdLine.push(emaFast[index] - emaSlow[index]);
  }

  const signalLine = computeEma(macdLine.slice(slow - 1), signalPeriod);
  const points: MacdPoint[] = [];

  for (let index = 0; index < signalLine.length; index += 1) {
    const dataIndex = slow - 1 + index;
    const macd = macdLine[dataIndex];
    const signal = signalLine[index];
    points.push({
      time: data[dataIndex].time,
      macd,
      signal,
      histogram: macd - signal,
    });
  }

  return points;
}
