import { describe, expect, it } from "vitest";
import { cvvValid, expiryValid, formatCardNumber, formatExpiry, luhnValid } from "./card";

describe("card form checks", () => {
  it("accepts test card numbers and rejects a changed digit", () => {
    expect(luhnValid("4111 1111 1111 1111")).toBe(true);
    expect(luhnValid("5555555555554444")).toBe(true);
    expect(luhnValid("4111 1111 1111 1112")).toBe(false);
    expect(luhnValid("4111")).toBe(false);
  });
  it("formats while typing", () => {
    expect(formatCardNumber("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatExpiry("0729")).toBe("07/29");
  });
  it("expiry must be a real month, this month or later", () => {
    const now = new Date(2026, 11, 12);
    expect(expiryValid("12/26", now)).toBe(true);
    expect(expiryValid("11/26", now)).toBe(false);
    expect(expiryValid("13/30", now)).toBe(false);
  });
  it("CVV length follows the card", () => {
    expect(cvvValid("123", "4111111111111111")).toBe(true);
    expect(cvvValid("1234", "378282246310005")).toBe(true);
    expect(cvvValid("123", "378282246310005")).toBe(false);
  });
});
