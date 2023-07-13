import fc from "fast-check";
import {
  $,
  ReviewFromUnknown,
  Integer,
  Eq as NumberEq,
} from "../src/Data/Number";
import { option } from "..";

test("parse integer should work", () => {
  fc.assert(
    fc.property(fc.integer(), (a) => {
      const S = $.integer;
      const p = S(ReviewFromUnknown);
      expect(option.isSome(p(a))).toBeTruthy();
      expect(
        option.Eq.option(NumberEq.number).equals(option.some(a), p(a))
      ).toBeTruthy();
    })
  );
});

test("parse non integer with integer schema should fail", () => {
  fc.assert(
    fc.property(fc.double(), (a) => {
      const S = $.integer;
      const p = S(ReviewFromUnknown);
      expect(option.isNone(p(a))).toBeTruthy();
    })
  );
});
