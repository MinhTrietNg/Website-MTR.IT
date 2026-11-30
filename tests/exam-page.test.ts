import { describe, expect, it } from 'vitest';
import {
  compareSheet,
  EMPTY_SHEET,
  examTotal,
  parseSheet,
  sheetKey,
  sumPoints,
  toggleId,
} from '@/lib/examSheet';
import { examSample } from './fixtures/exam-sample';

const subs = examSample.subtasks;

describe('phiếu ước lượng', () => {
  it('cộng điểm các subtask được tích, bỏ id lạ và id trùng', () => {
    expect(sumPoints(subs, [])).toBe(0);
    expect(sumPoints(subs, ['st1'])).toBe(40);
    expect(sumPoints(subs, ['st1', 'st2', 'st1', 'khong-co'])).toBe(100);
  });

  it('tổng điểm đề ưu tiên totalPoints', () => {
    expect(examTotal(subs)).toBe(100);
    expect(examTotal(subs, 120)).toBe(120);
  });

  it('bật tắt id', () => {
    expect(toggleId(['st1'], 'st2')).toEqual(['st1', 'st2']);
    expect(toggleId(['st1', 'st2'], 'st1')).toEqual(['st2']);
  });

  it('so sánh ước lượng với thực tế', () => {
    expect(compareSheet(subs, { estimate: ['st1', 'st2'], solved: ['st1'] })).toEqual({
      estimated: 100,
      actual: 40,
      delta: -60,
    });
    expect(compareSheet(subs, { estimate: [], solved: ['st2'] }).delta).toBe(60);
  });

  it('đọc phiếu đã lưu, sai dạng thì về phiếu rỗng', () => {
    expect(sheetKey('abc')).toBe('mtr.exam.abc');
    expect(parseSheet(null)).toEqual(EMPTY_SHEET);
    expect(parseSheet('{hỏng')).toEqual(EMPTY_SHEET);
    expect(parseSheet('[1]')).toEqual(EMPTY_SHEET);
    expect(
      parseSheet(JSON.stringify({ estimate: ['st1', 3], locked: true, solved: 'x' })),
    ).toEqual({ estimate: ['st1'], locked: true, skipped: false, solved: [] });
  });
});
