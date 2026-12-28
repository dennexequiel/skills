import { expect, test } from "bun:test"
import { hasPortableEntries } from "../scripts/smoke-opencode"

test("requires both portable entries exactly once in the native discovery list", () => {
  const review = { name: "check-that-work" }
  const legacy = { name: "ace" }
  expect(hasPortableEntries({ data: [review, legacy, { name: "other" }] })).toBe(true)
  expect(hasPortableEntries({ data: [{ id: "ace" }, { id: "check-that-work" }] })).toBe(true)
  expect(hasPortableEntries({ data: [review] })).toBe(false)
  expect(hasPortableEntries({ data: [review, legacy, legacy] })).toBe(false)
  expect(hasPortableEntries({ data: "ace check-that-work" })).toBe(false)
})
