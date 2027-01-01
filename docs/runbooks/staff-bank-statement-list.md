# Runbook: adding a list for a bank statement the system could not read

For the helpline, the finance officer and the Pariwar Admin. Stories 7.17 (`2026-12-27-690`, `-691`, `2026-12-28-692`), 7.16 (`2026-12-30-729`), 7.28 (`2026-12-30-739`) and 7.27 (`2026-12-30-743`).

A family sent its bank's own file, and the system could not be sure that it read it. The family was told: *"someone from our team will read it for you within a day or two."* Nobody types
the statement in. A program on an office computer makes a list of the deposits, you add the list, and the system checks it against the bank's own file.

## 1. Prerequisites

- **Bank statements** shows the statement as *Waiting for staff*, with a link **Open this file**.
- **To add a list:** the permission to file claims (the helpline). **To check a list, or to close one without a list:** the permission to review reconciliation (the finance officer, the Pariwar Admin).
- A fresh code for each kind of act: opening, adding, checking, closing. The page asks for it.
- An **office computer** with the program that makes the list. ⚠ That program does not exist yet (row `7-26`, roster Row 81 (l)). Until it does, the list has to be made by hand in a spreadsheet on that computer.

**Try the easier way first.** If the family can get an Excel or CSV file from the bank, add that instead (`helpline-bank-statement-files.md`). It usually needs no list.

### Before you open a file

Every file is checked for harmful content before it is stored. ⚠ **A locked file could not be looked into**, and no scanner finds everything. So:

- The **antivirus program of the office computer is on** and up to date. If it is not, do not open the file; tell the engineering on-call.
- If the computer warns about the file, ⛔ do not open it. Do not press *Enable content* or *Enable macros*: a bank statement never needs it. Tell the engineering on-call.

### Four rules

1. ⛔ **Only on this office computer.** Never your own phone or laptop, never e-mail or WhatsApp.
2. ⛔ **No website and no online AI.** Do not upload the file or the list to a PDF converter, a translator or a chat program. The file holds a family's whole account.
3. ⛔ **The password is only for opening this file.** Do not write it down, send it, or say it to anyone. Never ask a family for a password.
4. **Delete both files afterwards:** the bank's file and your list, from the downloads folder and from the bin.

## 2. Step-by-step procedure

### Adding a list (the helpline)

1. **Bank statements** → the drive → **Open this file**.
2. **Open the file.** The page gives a link that works for five minutes. Each opening is recorded with your name.
   - *This file is locked. This password opens it:* → **Copy the password**, and type it when the computer asks.
   - *We could not get the password just now:* wait a minute and open the file again. ⛔ Do not ask the family for another file, and do not close the request for this.
   - *We have no password that opens it:* ⛔ do not ask the family for it. Ask for a file without a password, or for Excel or CSV.
3. **Make the list** with the program. One deposit on each line, **three values in this order: date, amount, payment number**.
   - Every deposit in the days that the page names, and nothing else. Lines outside those days are left out by themselves.
   - ⛔ Withdrawals. ⛔ A withdrawal that came back, which some banks print as a withdrawal with a minus.
   - Dates: `15/12/2026`, `15-12-2026` or `2026-12-15`, the day first.
   - The payment number: 12 digits (UPI, IMPS), 16 letters and digits (NEFT) or 22 (RTGS). No number printed: leave it empty.
   - No heading row is needed. If there is one it is exactly `date,amount,payment_number`.
   - ⛔ No other column: no names, balances or bank's own ids. A list with other headings or a fourth value is refused, and nothing is sent.
   - An amount with a comma goes in quotation marks: `"1,500"`.
   - ⚠ **Excel changes long numbers** into `4.12E+11`. Format the column as text before the numbers go in. Save as CSV.
4. **Paste the list, or choose its CSV file.** The page shows how many deposits it read, and their total. Lines it cannot use are named by their row: correct them.
5. **Check the list.** The system answers:

| It says | What to do |
|---|---|
| *The list agrees with the bank's file.* | Done. The payments are matched shortly. |
| *The list does not agree.* It names what is missing and what is too many. | Correct the list. The bank's own balances prove the dates and amounts, so there is no way round this. A wrong amount shows once on each side. |
| *The system is not sure about these payment numbers.* | Look at those lines in the bank's file. Correct them, or, if the list is right, **Send it to a second person**. |
| *Many payment numbers may stand on the wrong payment. Check in the bank's file whether the text of a payment stands above its line or below it.* | If the text stands on the other side, make the list again and choose that side. If the list is right, send it to a second person. |
| *This file covers the days to …, before the last day to pay.* | The bank printed that last day, or the last line is later still. If you see a later last day on the statement, enter it; a second person will check. If not, send the list again: it is used, and the drive needs another file for the days that are missing. |
| *The last line of this file is dated …, before the last day to pay.* | Look at the statement. If the bank printed a later last day, tick *The statement prints other days* and enter it; a second person will check. If not, send the list again. |
| *The system could not finish checking this list.* | Nothing was saved, and it says nothing about the list: the system was busy. Wait a few minutes and press **Check the list** again. If it happens again, **Send it to a second person**, who compares every line. Enter the first and last day that the bank printed on the file when the page asks. |
| *Enter the first and last day.* | The file does not prove which days it covers. Enter the days that the bank printed on it. A second person will check. |
| *The list is saved. A second person must accept it.* | Tell the finance officer or the Pariwar Admin. |

6. **Delete the bank's file and your list.**

### Checking a list (the finance officer, the Pariwar Admin)

You are asked only when the system has a doubt, when it cannot prove the file, or when it could not finish checking. ⛔ Whoever sent any list for this file cannot check it.

1. **Open the file** yourself.
2. *The balances in this file do not prove it*, or *The system could not finish checking this list:* **count the deposits first**, in the days that the page names. Money paid in, not withdrawals. The list is shown when your count is the same. Then compare every line.
3. *The system is not sure about a payment number:* look at the marked lines first.
   - *Many payment numbers may stand on the wrong payment:* this marks no line by itself. Look in the bank's file on which side of its line a payment's text stands, above or below. If the list took the other side, send it back with *A line is wrong*.
4. *Staff entered these days:* check that the bank printed them.
5. **Accept the list**, or **Send it back** and say what is wrong. You do not correct a line yourself.
6. **Delete the bank's file.**

### Closing without a list (the finance officer, the Pariwar Admin)

⛔ This cannot be undone.

| Reason | What it means later |
|---|---|
| The same file has been read since (you choose which one) | Whoever decides about a member's payment is not warned about this file any more. |
| It is not a bank statement | The same. |
| It cannot be read | They are still warned: a payment may have been in it. |
| The stored file is missing | The same. |

## 3. Rollback procedure

- **A list that waits:** the second person sends it back, and a new one is added. The statement cannot be withdrawn while a list waits.
- **A list that was accepted, and a line in it is wrong:** tell the finance officer or the Pariwar Admin the same day which line. They withdraw the whole statement, and the file is added again with a correct list. ⛔ One line alone cannot be changed.
  1. **Bank statements** → the drive → the statement → **Withdraw this statement** → *Its list has a wrong line*.
  2. The number of confirmed payments that rest on it may be large here. That is normal: the payments that the correct list shows will need no decision, except those in step 4 on a line with no usable payment number.
  3. **Get the same file added again**, then add the correct list. Staff keep no copy of a family's file: ask the family to send it again in the app.
  4. A payment that the correct list does not show stays on the **Reconciliation review** list, as *Confirmed on a withdrawn statement*. So does one that a reviewer confirmed on a line with no usable payment number, whatever the new list shows. The finance officer or the Pariwar Admin decides about each.
- **A request that was closed:** not to be undone. Add the file again as a new statement.

## 4. Verification checks

On **Bank statements**, under the drive:

- *Waiting to be read*, and after a short while *Read*, with *"… deposits, read from a list that staff added. It covers … to …"*.
- The system takes the days from what the bank printed above the payments, and from the first and last line. ⭐ A file that prints its days and shows no deposit needs one person only: say *The bank's file shows no deposit in these days*.
- *The statement added after the drive closed stops before the last day to pay:* the list was used, and the drive still needs a statement that reaches the last day.
- *The statement added after the drive closed does not cover any day of this drive:* it is for the wrong dates. Ask the family for the statement that covers the days of the drive.

## 5. Contact escalation list

- **The system says "could not be opened just now, or is no longer stored"** more than twice in an hour: the engineering on-call.
- **A file or a list was sent out of the office, or uploaded to a website:** this is a personal-data breach. Start `personal-data-breach-response.md` at once.
- **More than 5,000 deposits in one file:** ask the family for Excel or CSV. If they cannot get it, tell BigDev.
