import { describe, expect, it } from 'vitest';

import {
  formatExamCorrectAnswer as rawCorrectAnswer,
  formatExamQuestionOptions as rawOptions,
  formatExamUserAnswer as rawUserAnswer,
} from '@/lib/academy-exam-answer-display';
import type {
  AcademyQuestionContent,
  AcademyQuestionType,
  ExamUserAnswer,
} from '@/lib/academy-question-content';

/** 测试 fixture 故意省略与当前分支无关的字段，以覆盖防御性回退分支。 */
function options(type: string, content: unknown) {
  return rawOptions(type as AcademyQuestionType, content as AcademyQuestionContent);
}

function userAnswer(type: string, content: unknown, answer: unknown) {
  return rawUserAnswer(
    type as AcademyQuestionType,
    content as AcademyQuestionContent,
    answer as ExamUserAnswer | null | undefined,
  );
}

function correctAnswer(type: string, content: unknown) {
  return rawCorrectAnswer(type as AcademyQuestionType, content as AcademyQuestionContent);
}

describe('formatExamQuestionOptions', () => {
  it('letters single and multiple choices and fills blank option text', () => {
    expect(options('single_choice', { options: ['Kidney', '', 'Liver'] }))
      .toBe('A. Kidney\nB. 选项 2\nC. Liver');
    expect(options('multiple_choice', { options: ['A1', 'A2'] }))
      .toBe('A. A1\nB. A2');
  });

  it('returns a dash when choices have no options', () => {
    expect(options('single_choice', {})).toBe('—');
    expect(options('multiple_choice', { options: [] })).toBe('—');
  });

  it('formats true/false options', () => {
    expect(options('true_false', {})).toBe('A. 正确\nB. 错误');
  });

  it('formats fill-in-the-blank prompt with placeholder', () => {
    expect(options('fill_blank', {
      promptBefore: 'The organ is ',
      promptAfter: ' filtering blood.',
    })).toBe('The organ is【___】filtering blood.');
  });

  it('returns a dash when fill-in-the-blank has no prompt', () => {
    expect(options('fill_blank', { promptBefore: '  ', promptAfter: '' })).toBe('—');
    expect(options('fill_blank', {})).toBe('—');
  });

  it('returns a dash for short-answer questions', () => {
    expect(options('short_answer', {})).toBe('—');
  });
});

describe('formatExamUserAnswer', () => {
  const choices = { options: ['Kidney', 'Liver', 'Heart'] };

  it('returns a dash for null or undefined answers', () => {
    expect(userAnswer('single_choice', choices, null)).toBe('—');
    expect(userAnswer('true_false', {}, undefined)).toBe('—');
  });

  it('formats single choice numeric or numeric-string indexes', () => {
    expect(userAnswer('single_choice', choices, 0)).toBe('A. Kidney');
    expect(userAnswer('single_choice', choices, '2')).toBe('C. Heart');
  });

  it('fills a fallback label when the option text is missing', () => {
    expect(userAnswer('single_choice', { options: ['', 'Liver'] }, 0)).toBe('A（选项 1）');
    expect(userAnswer('single_choice', choices, 9)).toBe('J（选项 10）');
  });

  it('shows the raw value for non-numeric single choice answers', () => {
    expect(userAnswer('single_choice', choices, 'A')).toBe('A');
    expect(userAnswer('single_choice', choices, Number.NaN)).toBe('NaN');
  });

  it('formats multiple choice answers joined by 顿号', () => {
    expect(userAnswer('multiple_choice', choices, [0, '2'])).toBe('A. Kidney、C. Heart');
    expect(userAnswer('multiple_choice', choices, [1])).toBe('B. Liver');
  });

  it('shows the raw value when multiple choice indexes cannot be normalized', () => {
    expect(userAnswer('multiple_choice', choices, 'A,B')).toBe('A,B');
    expect(userAnswer('multiple_choice', choices, [])).toBe('');
  });

  it('formats boolean true/false answers and raw values', () => {
    expect(userAnswer('true_false', {}, true)).toBe('正确');
    expect(userAnswer('true_false', {}, false)).toBe('错误');
    expect(userAnswer('true_false', {}, 'yes')).toBe('yes');
  });

  it('returns string representation for short answer and fill blank', () => {
    expect(userAnswer('short_answer', {}, 'nephrology')).toBe('nephrology');
    expect(userAnswer('fill_blank', {}, 'kidney')).toBe('kidney');
  });
});

describe('formatExamCorrectAnswer', () => {
  it('formats single choice correct index with option text or fallback', () => {
    expect(correctAnswer('single_choice', {
      options: ['Kidney', 'Liver'],
      correctAnswerIndex: 0,
    })).toBe('A. Kidney');
    expect(correctAnswer('single_choice', {
      options: ['', 'Liver'],
      correctAnswerIndex: 0,
    })).toBe('A（选项 1）');
  });

  it('formats multiple choice correct indexes or dash when empty', () => {
    expect(correctAnswer('multiple_choice', {
      options: ['Kidney', 'Liver', 'Heart'],
      correctAnswerIndexes: [0, 2],
    })).toBe('A. Kidney、C. Heart');
    expect(correctAnswer('multiple_choice', {
      options: ['Kidney'],
      correctAnswerIndexes: [],
    })).toBe('—');
    expect(correctAnswer('multiple_choice', {
      options: ['Kidney'],
    })).toBe('—');
  });

  it('formats true/false correct answer', () => {
    expect(correctAnswer('true_false', { correctAnswer: true })).toBe('正确');
    expect(correctAnswer('true_false', { correctAnswer: false })).toBe('错误');
  });

  it('formats short answer or fill blank correct answer with dash fallback', () => {
    expect(correctAnswer('short_answer', { correctAnswer: '  Kidney  ' }))
      .toBe('Kidney');
    expect(correctAnswer('fill_blank', { correctAnswer: '' })).toBe('—');
    expect(correctAnswer('fill_blank', {})).toBe('—');
  });
});
