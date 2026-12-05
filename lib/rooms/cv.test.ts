import { expect, test } from "vitest";
import { cvsFor } from "./cv";

test("teacher gets only the teaching CV", () => expect(cvsFor("teacher").map((c) => c.track)).toEqual(["teaching"]));
test("engineer gets only the engineering CV", () => expect(cvsFor("engineer").map((c) => c.track)).toEqual(["engineering"]));
test("overview offers both, teaching first", () =>
  expect(cvsFor("overview").map((c) => c.track)).toEqual(["teaching", "engineering"]));
