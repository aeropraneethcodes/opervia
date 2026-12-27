// Each sequence follows the operating procedure for the corresponding practice scenario.
export const workflows: Record<
  string,
  { steps: string[]; explanation: string; speaker: string; good: string; rethink: string }
> = {
  early: {
    steps: [
      "Acknowledge the arrival",
      "Verify the reservation",
      "Confirm the matching room passed inspection",
      "Request supervisor approval before issuing a key",
    ],
    explanation:
      "A vacant room still needs inspection and approval. Offer luggage storage if it is not ready.",
    speaker: "Guest",
    good: "“Thanks for checking. I can leave my bags while you confirm.”",
    rethink: "“Does that mean I can go straight upstairs?”",
  },
  bill: {
    steps: [
      "Acknowledge the disputed charge",
      "Verify the stay privately",
      "Trace the charge to its source",
      "Agree on a manager-owned follow-up",
    ],
    explanation: "A correction needs authorization. Give the guest a clear owner and update time.",
    speaker: "Guest",
    good: "“I appreciate you checking before I leave.”",
    rethink: "“So is the charge definitely coming off?”",
  },
  quiet: {
    steps: [
      "Acknowledge the repeat complaint",
      "Review earlier actions",
      "Contact the duty lead",
      "Agree on a follow-up time",
    ],
    explanation: "The lead needs the history, and the guest needs a specific update.",
    speaker: "Guest",
    good: "“Thank you. Please call me when you have an update.”",
    rethink: "“I already tried that. Who is actually handling this?”",
  },
  key: {
    steps: [
      "Speak with the guest privately",
      "Verify identity against the registered record",
      "Ask the duty manager if authorization is unclear",
      "Invalidate the old key and issue an authorized replacement",
    ],
    explanation:
      "Access depends on verified authorization. Never disclose room details to an unverified visitor.",
    speaker: "Guest",
    good: "“I understand. Can my partner come down to verify?”",
    rethink: "“Why do you need to check if I know the room number?”",
  },
  door: {
    steps: [
      "Respect the do-not-disturb sign",
      "Skip service and log the time",
      "Notify the housekeeping lead",
      "Follow the lead’s approved follow-up",
    ],
    explanation:
      "A colleague’s assumption does not override a do-not-disturb sign. The lead handles follow-up.",
    speaker: "Housekeeping lead",
    good: "“Thanks for logging it. I’ll handle the follow-up.”",
    rethink: "“Did you confirm that the room was cleared for service?”",
  },
  linen: {
    steps: [
      "Confirm the guest’s towel request",
      "Check available clean stock",
      "Ask the floor lead for replenishment",
      "Agree on delivery and record any outstanding request",
    ],
    explanation: "Check stock before promising delivery. Keep the guest informed about the next step.",
    speaker: "Guest",
    good: "“That works. I’ll be in my room.”",
    rethink: "“When should I expect the towels?”",
  },
  lost: {
    steps: [
      "Record where and when the item was found",
      "Place it in a numbered bag",
      "Hand it to the supervisor for secure storage",
      "Refer inquiries to the duty manager",
    ],
    explanation: "A recorded chain of custody protects the guest and the team.",
    speaker: "Housekeeping lead",
    good: "“I have the bag number. I’ll log it in storage.”",
    rethink: "“Where is the record of where you found it?”",
  },
  inspection: {
    steps: [
      "Identify and document the defect",
      "Tell the floor lead",
      "Keep the room out of the ready list pending review",
      "Confirm the repair or approved disposition with the inspector",
    ],
    explanation:
      "A made bed does not establish room readiness. The inspector needs the defect and its status.",
    speaker: "Inspector",
    good: "“I’ll review the curtain with the lead before release.”",
    rethink: "“Is the curtain issue recorded before we release the room?”",
  },
  mentor: {
    steps: [
      "Protect the current guest interaction",
      "Give the trainee a clear next step",
      "Explain the approval rule in private",
      "Observe the trainee repeat the process",
    ],
    explanation: "Keep the line moving and schedule a focused observation of the approval step.",
    speaker: "Trainee",
    good: "“I’ll check with you before I promise early access.”",
    rethink: "“What should I tell the next guest who asks?”",
  },
  handoff: {
    steps: [
      "Identify unresolved requests",
      "Confirm an owner for each request",
      "Share follow-up times with the incoming team",
      "Confirm the new employee understands the next steps",
    ],
    explanation: "A handover needs named ownership and follow-up times so requests do not disappear.",
    speaker: "Incoming lead",
    good: "“I have both follow-ups and their owners.”",
    rethink: "“Who is taking the requests after you leave?”",
  },
  recovery: {
    steps: [
      "Listen and acknowledge the delay",
      "Verify the reservation and timeline",
      "Bring the request to the authorized manager",
      "Agree on a specific update time",
    ],
    explanation: "Acknowledge the impact and involve the person authorized to approve a refund.",
    speaker: "Guest",
    good: "“Thank you. I’ll wait for the manager’s update.”",
    rethink: "“Can you confirm who can approve that?”",
  },
  rush: {
    steps: [
      "Review arrivals and urgent tasks",
      "Assign coverage to experienced staff",
      "Give the trainee a supported task",
      "Set a check-in time for the team",
    ],
    explanation:
      "Prioritize arrivals, keep the trainee supported and reassess coverage as the shift changes.",
    speaker: "Trainee",
    good: "“I know my task and when to check back.”",
    rethink: "“Who should I ask if the line gets busy?”",
  },
}
export function workflowScore(id: string, order: unknown): number {
  const steps = workflows[id]?.steps
  if (
    !steps ||
    !Array.isArray(order) ||
    order.length !== steps.length ||
    new Set(order).size !== steps.length ||
    !order.every((n) => Number.isInteger(n) && n >= 0 && n < steps.length)
  ) {
    throw Error("Arrange every step once before checking.")
  }
  return Math.round((100 * order.filter((n, i) => n === i).length) / steps.length)
}
