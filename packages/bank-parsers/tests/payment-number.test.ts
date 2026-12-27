// Which payment number does a line carry — Story 7.19 (AC6). Every number is invented.
import { describe, expect, it } from 'vitest';

import { findPaymentNumber, holdsPaymentNumber, saysChannel, withoutLineBreaks } from '../src/payment-number.js';

const found = (number: string) => ({ kind: 'found', number });
const A = '512345678901';
const B = '512345678902';
const RTGS = 'SBINR12026010512345678';
const NEFT = 'SBIN526010123456';

describe('findPaymentNumber', () => {
  it.each([
    ['the reference column wins over a number elsewhere in the narration', [A], `UPI/RAM/${B}/X`, found(A)],
    ['⛔ the reference column and a DIFFERENT number right after the channel word: none (`-686`)', [A], `UPI/CR/${B}/X`, { kind: 'two' }],
    ['… the same number in both is one', [A], `UPI/CR/${A}/X`, found(A)],
    ['… a mobile right after the channel word does not argue with the reference column', [A], 'UPI/919876543210/X', found(A)],
    ["HDFC's sixteen digits are the last twelve", [`0000${A}`], 'UPI-X', found(A)],
    ['sixteen digits that do not start with four zeros are nothing', [`1234${A}`], 'X', { kind: 'none' }],
    ['zeros are no number', ['0000000000000000'], 'X', { kind: 'none' }],
    ['a cheque number is no payment number', ['004512'], `UPI/CR/${A}/X`, found(A)],
    ['the second reference column is asked too', ['', A], 'X', found(A)],
    ['22 letters and digits', [], `RTGS CR-${RTGS}-X`, found(RTGS)],
    ['right after the channel word', [], `UPI/CR/${A}/RAM/919876543210@ybl/${B}`, found(A)],
    ['past the small words after it', [], `BY TRANSFER-UPI/P2A/REF NO ${A}/X`, found(A)],
    ['the only number in the text', [], `UPI/RAM/ram@oksbi/note/SBIN/${A}/x`, found(A)],
    ['the same number twice is one number', [], `UPI/RAM/${A}/${A}`, found(A)],
    ['two different numbers: none', [], `UPI/RAM/${A}/${B}`, { kind: 'two' }],
    ['a mobile number is no payment number', [], 'UPI/RAM/919876543210/x', { kind: 'none' }],
    ['… and does not make a second one', [], `UPI/RAM/919876543210/${A}`, found(A)],
    ['… but right after the channel word it is taken', [], 'UPI/CR/919876543210/x', found('919876543210')],
    ['… and in the reference column', ['919876543210'], 'x', found('919876543210')],
    ['a NEFT number is there, and not usable', [], `NEFT CR-${NEFT}-RAM`, { kind: 'neft' }],
    ['… one that starts with a digit too', [], 'NEFT Cr-ABCD0001XYZ-Ram Lal-ABCDE-123456789AB12345', { kind: 'neft' }],
    ['… in the reference column it wins', [NEFT], `NEFT/RAM/${A}`, { kind: 'neft' }],
    ['⛔ … but not over a different number right after the channel word', [NEFT], `NEFT/${A}`, { kind: 'two' }],
    ['⛔ a 16-character id in the column hides no UPI number', ['TXN0000012345678'], `UPI/RAM/ram@oksbi/${A}/x`, { kind: 'two' }],
    ['⛔ … nor one right after the channel word', [], `UPI/ABCD12345678EF90/${A}`, { kind: 'two' }],
    ['⛔ … nor one that is broken over two lines', [], 'UPI/RAM/ABCD12345678EF90/51234\n5678901', { kind: 'two' }],
    ['… on a NEFT line an account number beside it changes nothing', [], `NEFT CR-${NEFT}-RAM-${A}`, { kind: 'neft' }],
    ['⛔ a mobile right after the channel word, with another number on the line: neither', [], `UPI-919876543210-RAM-${A}-PAY`, { kind: 'two' }],
    ['part of a longer word is nothing', [], `UPI/RAM/X${A}Y`, { kind: 'none' }],
    ['nothing', [], 'CASH DEPOSIT', { kind: 'none' }],
    ['⛔ two numbers in one reference cell: none', [`${A} ${B}`], 'x', { kind: 'two' }],
    ['⛔ two reference columns that differ: none', [A, B], `UPI/CR/${A}/x`, { kind: 'two' }],
    ['… the same number twice, padded once, is one', [A, `0000${A}`], 'x', found(A)],
    ['… a payment number beside a NEFT number', [`${NEFT} ${A}`], 'x', { kind: 'two' }],
    ['⛔ two channel words, each with its number: none', [], `UPI/CR/${A}/RAM IMPS/${B}/x`, { kind: 'two' }],
    ['… with the same number: one', [], `UPI/CR/${A}/RAM UPI/${A}/x`, found(A)],
    ['⛔ an address that starts with twelve digits is no number, also after the channel word', [], `UPI/919876543210@ybl/${A}/x`, found(A)],
  ])('%s', (_name, references, narration, expected) => {
    expect(findPaymentNumber(references, narration)).toEqual(expected);
  });

  it('a line break inside the number, and between two words', () => {
    expect(findPaymentNumber([], 'UPI/CR/5123456\n78901/RAM')).toEqual(found(A));
    expect(findPaymentNumber([], `BY TRANSFER\n${A}`)).toEqual(found(A));
    expect(findPaymentNumber([`51234567\r\n8901`], 'x')).toEqual(found(A));
  });

  it('⛔ two numbers below each other are not one: SBI prints a card fee as "AMC 123456", and "654321*1234" on the next line', () => {
    expect(findPaymentNumber([], 'DEBIT ATMCard AMC\n512345\n678901*1234')).toEqual({ kind: 'none' });
    expect(findPaymentNumber([], 'UPI SETTLEMENT NO\nBATCH 512345\n678901 X')).toEqual({ kind: 'none' }); // with a channel word too: such a file goes to a person
    // Whole on its own line, it is a number; so is one broken right after the channel word, where nothing else can stand.
    expect(findPaymentNumber([], `UPI/RAM/ram@oksbi\n${A}/x`)).toEqual(found(A));
    expect(findPaymentNumber([], 'WDL TFR\nIMPS/P2A/51234567\n8901/x')).toEqual(found(A));
    expect(findPaymentNumber([], 'NEFT*ABCD0001234*SBIN52601\n0123456*RAM')).toEqual({ kind: 'neft' });
  });

  it("⛔ 22 characters are a bank's number only when they start with its four letters: a card purchase has the shop's name glued on", () => {
    for (const glued of [`${A}KIRANASTOR`, 'AB1234567890KIRANASTOR', 'KIRANASTOR12345678ABCD']) {
      expect(findPaymentNumber([], `POS PURCHASE ${glued}`)).toEqual({ kind: 'none' });
      expect(holdsPaymentNumber(glued)).toBe(false);
    }
    expect(findPaymentNumber([], `POS PURCHASE ${RTGS}`)).toEqual(found(RTGS));
  });

  it('the tail of a long id on the next line is not a second number', () => {
    expect(findPaymentNumber([], `UPI/RAM/ram@oksbi/${A}/ICIa9b8c7d6e5f4\n${B}/x`)).toEqual(found(A));
  });
});

describe('the words around it', () => {
  it('knows a channel word, joined to letters too, and not inside another word or an address', () => {
    for (const text of ['UPI/x', 'by upi', 'NEFTINW-1', 'UPIAR/1', 'MMT/IMPS/1', 'RTGS']) expect(saysChannel(text)).toBe(true);
    for (const text of ['OCCUPIED', 'ram@upi', 'CASH', 'CUPID']) expect(saysChannel(text)).toBe(false);
  });

  it('only a number that could confirm a member shows the side of a PDF', () => {
    expect(holdsPaymentNumber(`x/${A}/y`)).toBe(true);
    expect(holdsPaymentNumber(NEFT)).toBe(false);
    expect(holdsPaymentNumber('919876543210')).toBe(false);
  });

  it('joins what a break cut, and parts what it parted', () => {
    expect(withoutLineBreaks('AB12\n34CD')).toBe('AB1234CD');
    expect(withoutLineBreaks('RAMESH\nKUMAR')).toBe('RAMESH KUMAR');
    expect(withoutLineBreaks('REF\n1234')).toBe('REF 1234');
  });
});
