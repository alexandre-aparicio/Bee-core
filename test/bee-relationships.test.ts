import test from "node:test";
import assert from "node:assert/strict";
import { isValidRelationshipPair, parseRelationshipDate } from "../src/plugins/bee-relationships/bee-relationships.plugin.ts";

test("person-to-business relationship types require person then business", () => {
  for (const type of ["employment", "representative", "commercial_contact", "contact_person", "owner"]) {
    assert.equal(isValidRelationshipPair(type, "person", "business"), true, type);
    assert.equal(isValidRelationshipPair(type, "business", "person"), false, type);
    assert.equal(isValidRelationshipPair(type, "person", "person"), false, type);
  }
});

test("business-to-business relationship types require two businesses", () => {
  for (const type of ["customer", "supplier", "partner"]) {
    assert.equal(isValidRelationshipPair(type, "business", "business"), true, type);
    assert.equal(isValidRelationshipPair(type, "person", "business"), false, type);
  }
});

test("unknown relationship types are rejected", () => {
  assert.equal(isValidRelationshipPair("friend", "person", "person"), false);
  assert.equal(isValidRelationshipPair(null, "person", "business"), false);
});

test("valid ISO dates and timestamps are parsed", () => {
  assert.equal(parseRelationshipDate("2026-12-03")?.toISOString(), "2026-12-03T00:00:00.000Z");
  assert.equal(parseRelationshipDate("2026-12-03T10:30:00Z")?.toISOString(), "2026-12-03T10:30:00.000Z");
  assert.equal(parseRelationshipDate("2026-12-03T11:30:00+01:00")?.toISOString(), "2026-12-03T10:30:00.000Z");
});

test("invalid, normalized and non-ISO dates are rejected", () => {
  assert.equal(parseRelationshipDate("2026-02-30"), null);
  assert.equal(parseRelationshipDate("03/12/2026"), null);
  assert.equal(parseRelationshipDate(1764757800000), null);
  assert.equal(parseRelationshipDate("2026-12-03T10:30:00"), null);
  assert.equal(parseRelationshipDate("2026-12-03T25:61:00Z"), null);
  assert.equal(parseRelationshipDate("2026-12-03T10:30:00+99:99"), null);
  assert.equal(parseRelationshipDate("2026-12-03".repeat(10)), null);
});
