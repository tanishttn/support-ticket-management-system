import {
  ALLOWED_STATUS_TRANSITIONS as SHARED_TRANSITIONS,
  getAllowedNextStatuses as sharedGetAllowedNextStatuses,
  isValidStatusTransition as sharedIsValidStatusTransition,
} from "../../shared/statusTransitions";
import {
  ALLOWED_STATUS_TRANSITIONS,
  getAllowedNextStatuses,
  isValidStatusTransition,
} from "../src/constants/statusTransitions";
import { TICKET_STATUSES } from "../src/constants/enums";

describe("statusTransitions", () => {
  it("keeps backend and shared transition maps in sync", () => {
    expect(ALLOWED_STATUS_TRANSITIONS).toEqual(SHARED_TRANSITIONS);
    expect(getAllowedNextStatuses).toBe(sharedGetAllowedNextStatuses);
    expect(isValidStatusTransition).toBe(sharedIsValidStatusTransition);
  });

  it("defines exactly the assignment-required valid transitions", () => {
    expect(ALLOWED_STATUS_TRANSITIONS.Open).toEqual([
      "In Progress",
      "Cancelled",
    ]);
    expect(ALLOWED_STATUS_TRANSITIONS["In Progress"]).toEqual([
      "Resolved",
      "Cancelled",
    ]);
    expect(ALLOWED_STATUS_TRANSITIONS.Resolved).toEqual(["Closed"]);
    expect(ALLOWED_STATUS_TRANSITIONS.Closed).toEqual([]);
    expect(ALLOWED_STATUS_TRANSITIONS.Cancelled).toEqual([]);
  });

  it("covers every ticket status in the transition map", () => {
    for (const status of TICKET_STATUSES) {
      expect(ALLOWED_STATUS_TRANSITIONS[status]).toBeDefined();
    }
  });

  it.each([
    ["Open", "In Progress", true],
    ["In Progress", "Resolved", true],
    ["Resolved", "Closed", true],
    ["Open", "Cancelled", true],
    ["In Progress", "Cancelled", true],
    ["Open", "Closed", false],
    ["Open", "Resolved", false],
    ["In Progress", "Open", false],
    ["Resolved", "Cancelled", false],
    ["Closed", "In Progress", false],
    ["Cancelled", "Open", false],
    ["Open", "Open", false],
  ] as const)(
    "isValidStatusTransition(%s -> %s) returns %s",
    (fromStatus, toStatus, expected) => {
      expect(isValidStatusTransition(fromStatus, toStatus)).toBe(expected);
      expect(getAllowedNextStatuses(fromStatus).includes(toStatus)).toBe(
        expected,
      );
    },
  );
});
