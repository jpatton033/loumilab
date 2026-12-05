import { describe, expect, it } from "vitest";
import { duplicateRowsInFile, guessMapping, mapRows, normEmail, normPhone, parseCsv, toCsv } from "./crm";

describe("customer matching", () => {
  it("matches emails regardless of case and spaces", () => expect(normEmail("  Ana@Mail.COM ")).toBe("ana@mail.com"));
  it("matches phones by their last 10 digits", () => expect(normPhone("+1 (330) 555-0101")).toBe(normPhone("330.555.0101")));
  it("ignores too-short phone numbers", () => expect(normPhone("12-34")).toBeNull());
});

describe("CSV import", () => {
  it("parses quoted cells with commas", () =>
    expect(parseCsv('Name,Email\r\n"Lee, Ana",a@x.com\n')).toEqual([["Name", "Email"], ["Lee, Ana", "a@x.com"]]));
  it("guesses columns", () => expect(guessMapping(["Full name", "E-mail", "Mobile", "Notes"])).toEqual(["name", "email", "phone", "skip"]));
  it("skips rows without a name", () => {
    const r = mapRows([["", "a@x.com"], ["Bo", "b@x.com"]], ["name", "email"]);
    expect(r.skipped).toBe(1); expect(r.rows).toHaveLength(1);
  });
  it("flags likely duplicates in the file", () =>
    expect(duplicateRowsInFile([{ name: "A", email: "a@x.com" }, { name: "B", email: "A@x.com" }, { name: "C", phone: "3305550101" }])).toEqual([1]));
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas", () => expect(toCsv(["n"], [["=SUM(A1)"]])).toBe("n\r\n'=SUM(A1)"));
});
