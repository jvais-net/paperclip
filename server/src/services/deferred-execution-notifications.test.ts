import { describe, expect, it } from "vitest";
import { isAssignmentWakePayload } from "./deferred-execution-notifications.js";

describe("assignment wake payload", () => {
  it.each(["issue_assigned", "execution_review_requested", "execution_approval_requested", "execution_changes_requested"])(
    "replays %s like an assignment", wakeReason => {
      expect(isAssignmentWakePayload({ _paperclipWakeContext: { wakeReason } })).toBe(true);
    });
  it("leaves other wakes alone", () => {
    expect(isAssignmentWakePayload({ _paperclipWakeContext: { wakeReason: "issue_commented" } })).toBe(false);
    expect(isAssignmentWakePayload({})).toBe(false);
  });
});
