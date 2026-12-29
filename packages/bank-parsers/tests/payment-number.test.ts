// Which payment number does a line carry — Story 7.19 (AC6). Every number is invented.
import { describe, expect, it } from 'vitest';

import { findPaymentNumber, holdsPaymentNumber, inReferences, numbersIn, saysChannel, withoutLineBreaks } from '../src/payment-number.js';

const found = (number: string) => ({ kind: 'found', number });
const A = '512345678901';
const B = '512345678902';
const RTGS = 'SBINR12026010512345678';
const NEFT = 'SBIN526010123456';
const OTHER_NEFT = '123456789AB12345';
const MASKED = '123456XXXXXX1234';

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
    ['a NEFT number is a number (Story 7.24)', [], `NEFT CR-${NEFT}-RAM`, found(NEFT)],
    ['… one that starts with a digit too', [], 'NEFT Cr-ABCD0001XYZ-Ram Lal-ABCDE-123456789AB12345', found(OTHER_NEFT)],
    ['… in the reference column it wins', [NEFT], `NEFT/RAM/${A}`, found(NEFT)],
    ['… the same one in both places is one', [NEFT], `NEFT/${NEFT}/RAM`, found(NEFT)],
    ['⛔ two different ones, in the column and right after the channel word: none', [NEFT], `NEFT/${OTHER_NEFT}/RAM`, { kind: 'two' }],
    ['⛔ two different ones in the text: none', [], `NEFT/RAM/${NEFT}/${OTHER_NEFT}`, { kind: 'two' }],
    ['… a line that says RTGS too (ICICI)', [], `NEFT/RAM/RTGS NEFT ${NEFT}`, found(NEFT)],
    ['⛔ a mobile right after NEFT, with its number further on: neither', [], `NEFT/919876543210/RAM/${NEFT}`, { kind: 'two' }],
    ['⛔ a masked card number is none, on a NEFT line too', [MASKED], 'NEFT RAM', { kind: 'none' }],
    ['⛔ a 16-character word where nothing says NEFT: the bank’s own id, perhaps', [], `BY TRANSFER ${NEFT}`, { kind: 'unsure' }],
    ['⛔ … on a UPI line', [], `UPI/RAM/${NEFT}`, { kind: 'unsure' }],
    ['⛔ … on an RTGS line', [NEFT], 'RTGS CR RAM', { kind: 'unsure' }],
    ['⛔ … two of them there', [NEFT], `UPI/${OTHER_NEFT}/RAM`, { kind: 'unsure' }],
    ['… a mobile right after UPI is still the number beside such an id', [], `UPI/919876543210/RAM/${NEFT}`, found('919876543210')],
    ['22 characters are saved in capitals', [], `RTGS CR-${RTGS.toLowerCase()}-X`, found(RTGS)],
    ['⛔ … but not over a different number right after the channel word', [NEFT], `NEFT/${A}`, { kind: 'two' }],
    ['⛔ a 16-character id in the column hides no UPI number', ['TXN0000012345678'], `UPI/RAM/ram@oksbi/${A}/x`, { kind: 'two' }],
    ['⛔ … nor one right after the channel word', [], `UPI/ABCD12345678EF90/${A}`, { kind: 'two' }],
    ['⛔ … nor one that is broken over two lines', [], 'UPI/RAM/ABCD12345678EF90/51234\n5678901', { kind: 'two' }],
    ['… on a NEFT line an account number beside it changes nothing', [], `NEFT CR-${NEFT}-RAM-${A}`, found(NEFT)],
    ['⛔ a mobile right after the channel word, with another number on the line: neither', [], `UPI-919876543210-RAM-${A}-PAY`, { kind: 'two' }],
    ['⛔ a bank’s own id in the column, another 16-character number in the NEFT text: neither', ['TXN0000012345678'], `NEFT CR-SBIN0001234-RAM-${NEFT}`, { kind: 'two' }],
    ['⛔ … twelve digits in the column too', [A], `NEFT CR-SBIN0001234-RAM-${NEFT}`, { kind: 'two' }],
    ['… but the column’s, when it also stands right after the channel word', [NEFT], `NEFT/${NEFT}/RAM/${OTHER_NEFT}`, found(NEFT)],
    ['⛔ a UPI line whose remark says neft hides no UPI number behind the column’s id', ['TXN0000012345678'], `UPI/RAM/ram@oksbi/${A}/neft failed`, { kind: 'two' }],
    ['⛔ … nor one that ends its line, with digits on the next', ['TXN0000012345678'], `NEFT CR-SBIN0001234-RAM-${NEFT}\n12/12/2026`, { kind: 'two' }],
    ['a NEFT payer called Upinder: an account number beside it changes nothing', [NEFT], `NEFT CR UPINDER SINGH A/C ${A}`, found(NEFT)],
    ['… nor does a NEFT payer’s remark that says "upi"', [], `NEFT-${NEFT}-RAM-upi failed-${A}`, found(NEFT)],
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

  it('⛔ the channel in a column of its own says UPI: a remark that says "neft" hides no UPI number', () => {
    const [ref, text] = ['TXN0000012345678', `CR/ram@oksbi/${A}/neft failed`];
    expect(findPaymentNumber([ref], text, `UPI ${ref} ${text}`)).toEqual({ kind: 'two' });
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
    expect(findPaymentNumber([], 'NEFT*ABCD0001234*SBIN52601\n0123456*RAM')).toEqual(found(NEFT));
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

  it('⛔ a 16-character word is a number only where the payment says NEFT: in the text itself, or in the line it stands beside (F12)', () => {
    expect(numbersIn(`NEFT ${NEFT} ${A}`)).toEqual([NEFT, A]);
    expect(numbersIn(`${NEFT} ${A}`)).toEqual([A]);
    expect(numbersIn(NEFT, `01-12-2026 NEFT CR ${NEFT}`)).toEqual([NEFT]);
    expect(numbersIn(`NEFT ${NEFT}`, 'UPI')).toEqual([]); // the second text is the one that is asked
    expect(holdsPaymentNumber(NEFT, 'by neft')).toBe(true);
    expect(holdsPaymentNumber(`NEFT ${MASKED}`)).toBe(false);
    expect(inReferences([NEFT], 'NEFT CR')).toEqual(found(NEFT));
    expect(inReferences([NEFT], 'UPI CR')).toEqual({ kind: 'unsure' });
  });

  it('the channel in a column of its own: the whole line is asked', () => {
    expect(findPaymentNumber([NEFT], 'RAM LAL', `01-12-2026 NEFT RAM LAL ${NEFT} 500.00`)).toEqual(found(NEFT));
    expect(findPaymentNumber([NEFT], 'RAM LAL')).toEqual({ kind: 'unsure' });
    // ⛔ … but the text that says UPI beside a twelve-digit number is not overruled by it.
    expect(findPaymentNumber([NEFT], `UPI/RAM/x/${A}`, `NEFT ${NEFT} UPI/RAM/x/${A}`)).toEqual({ kind: 'two' });
  });

  it('joins what a break cut, and parts what it parted', () => {
    expect(withoutLineBreaks('AB12\n34CD')).toBe('AB1234CD');
    expect(withoutLineBreaks('RAMESH\nKUMAR')).toBe('RAMESH KUMAR');
    expect(withoutLineBreaks('REF\n1234')).toBe('REF 1234');
  });
});
