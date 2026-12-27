export const roles = ["Front desk", "Housekeeping", "Management"] as const
export type Role = (typeof roles)[number]
export type Step = { q: string; choices: string[]; answer: number; tip: string; why: string }
export type Scenario = {
  id: string
  role: Role
  title: string
  intro: string
  steps: Step[]
  watch: string
  custom?: boolean
}
const step = (q: string, choices: string[], answer: number, tip: string, why: string): Step => ({
  q,
  choices,
  answer,
  tip,
  why,
})
const [desk, rooms, lead] = roles
const scenario = (
  id: string,
  role: Role,
  title: string,
  intro: string,
  watch: string,
  ...steps: Step[]
): Scenario => ({ id, role, title, intro, steps, watch })
export const cases: Scenario[] = [
  scenario(
    "early",
    desk,
    "An early check-in",
    "“I know I’m early, but I’ve been traveling all night. Is there any way I can get into my room now?”",
    "Greet an early arrival, verify the reservation and explain who can approve the exception.",
    step(
      "It’s 11 a.m. Check-in starts at 3. What do you say first?",
      [
        "“Check-in starts at three. You’ll have to come back then.”",
        "“That sounds like a long trip. Let me check your reservation and see what we can do.”",
        "“Of course. I’ll get you a key right away.”",
      ],
      1,
      "How can you acknowledge the long trip without promising a room?",
      "Acknowledge the guest’s situation, then offer a concrete next step. You still need to verify the reservation and check what’s available.",
    ),
    step(
      "The guest is verified and booked a standard king. Which option would you propose to the shift lead?",
      [
        "An inspected standard king that’s been released for check-in",
        "A vacant standard king that’s waiting for inspection",
        "An inspected suite with a higher rate",
      ],
      0,
      "Compare both room type and inspection status.",
      "The released king matches the booking. A vacant room can still need inspection, and a suite would change the reservation.",
    ),
    step(
      "At this hotel, early entry requires a supervisor’s approval. The guest asks for a key. What do you say?",
      [
        "“I’ll give you a key while the manager checks.”",
        "“I’ll move you to a suite so we can avoid the wait.”",
        "“I’ve found a room that could work. Let me confirm early access with my supervisor.”",
      ],
      2,
      "A suitable room is only one part of the decision.",
      "Be clear about the approval you still need. Stay with the request and update the guest, even if the answer takes a few minutes.",
    ),
  ),
  scenario(
    "bill",
    desk,
    "A surprise on the bill",
    "“Why is there a parking charge? I didn’t even bring a car.”",
    "Review a disputed charge and agree on a follow-up without promising an adjustment.",
    step(
      "The guest has a train to catch. What’s your first move?",
      [
        "“Our system adds parking automatically. It’s probably right.”",
        "“I’ll remove the charge now and ask accounting later.”",
        "“Thanks for pointing that out. Let’s review this together so I can check where it came from.”",
      ],
      2,
      "Start with the guest’s concern and the charge details.",
      "Acknowledge the concern, verify the stay in private and trace the charge before promising a change.",
    ),
    step(
      "The charge is unclear. Only the duty manager can approve a correction. What should you do?",
      [
        "Ask the guest to call back during the next shift.",
        "Send the details to the duty manager and agree on a time and contact method for an update.",
        "Promise a refund by the end of the day.",
      ],
      1,
      "Someone should own the follow-up after the guest leaves.",
      "Give the guest a specific next step. Record the owner and time in the approved system so the request survives a shift change.",
    ),
  ),
  scenario(
    "quiet",
    desk,
    "A noisy neighbor",
    "“This is the second time I’ve called. I have a meeting at seven and I can’t sleep.”",
    "Acknowledge a repeat complaint, escalate and agree on a follow-up time.",
    step(
      "How would you respond?",
      [
        "“I’m sorry you’re still dealing with this. Let me check what we’ve already tried and contact the duty lead.”",
        "“I’m sure the other guests will settle down soon.”",
        "“Would you go over and ask them to quiet down?”",
      ],
      0,
      "The caller has already asked once. What changes this time?",
      "Recognize the repeat call and take ownership. Follow the hotel’s escalation procedure without identifying other guests.",
    ),
    step(
      "The duty lead is handling the complaint. You finish in five minutes. How do you hand it off?",
      [
        "End your shift once you have told the duty lead.",
        "Ask the caller to try again after the shift change.",
        "Confirm who will check back with the guest, at what time, and log that handoff privately.",
      ],
      2,
      "Who will tell the caller what happened?",
      "A handoff is complete when a specific person accepts the next action. The guest should have a clear expectation for the update.",
    ),
  ),
  scenario(
    "key",
    desk,
    "A replacement key",
    "“I left my key upstairs. My partner booked the room. Can you make me another?”",
    "Handle a key request discreetly and involve the shift lead if verification cannot be completed.",
    step(
      "What do you do before discussing a room?",
      [
        "Read out the booking details and ask the visitor to confirm.",
        "Follow the property’s identity and access checks in private.",
        "Ask another guest to confirm that they know the visitor.",
      ],
      1,
      "Consider how much information you would give someone you haven’t verified.",
      "Let the visitor provide the details. Use the approved process to verify identity and authorization before discussing a stay or providing access.",
    ),
    step(
      "The visitor can’t complete the check. What’s a useful response?",
      [
        "“I can ask our supervisor to help with the next verification step.”",
        "“I’ll tell you the room number so you can knock.”",
        "“I can issue a temporary key instead.”",
      ],
      0,
      "A temporary key still allows entry.",
      "Help the visitor reach the right person while protecting the guest’s information. Leave access decisions to the approved process.",
    ),
  ),
  scenario(
    "door",
    rooms,
    "A do-not-disturb sign",
    "Your last scheduled room has a do-not-disturb sign. A colleague says the guest left an hour ago.",
    "Demonstrate the privacy procedure and make a clear handoff for deferred service.",
    step(
      "At this property, a posted sign pauses routine service. What do you do?",
      [
        "Enter because a coworker saw the guest leave.",
        "Respect the sign and record service as deferred in the approved system.",
        "Move the sign aside and knock until someone answers.",
      ],
      1,
      "A teammate’s observation doesn’t replace the posted request.",
      "Respect the request. Record what you observed and check the hotel’s procedure for any later follow-up.",
    ),
    step(
      "The sign is still there at shift change. Which handoff helps the most?",
      [
        "“Service deferred due to privacy sign. Evening lead to review at the scheduled follow-up.”",
        "“Guest is probably away. Try again.”",
        "“Room complete.”",
      ],
      0,
      "Leave a fact, an owner, and a next action.",
      "A factual handoff respects privacy and tells the next shift exactly what remains. Use your property’s approved timing for follow-up.",
    ),
  ),
  scenario(
    "linen",
    rooms,
    "A last-minute towel request",
    "A guest in the hallway asks for fresh towels. Your cart has just one set left and another delivery is due.",
    "Confirm a request, arrange supplies and close the loop with the guest.",
    step(
      "What can you say without overpromising?",
      [
        "“Take as many as you like. I’ll find more later.”",
        "“Someone else will be here soon.”",
        "“How many sets do you need? Let me check with my team and confirm a delivery time.”",
      ],
      2,
      "Get the quantity and check what you can actually deliver.",
      "Clarify the request and use the hotel’s delivery procedure. Give an estimate only once you know who can fill it.",
    ),
    step(
      "A teammate agrees to deliver the towels. What do you record?",
      [
        "That the request is finished as soon as someone accepts it.",
        "The request, the teammate handling it and the agreed delivery time. Confirm completion afterward.",
        "Only that the linen closet needs restocking.",
      ],
      1,
      "An accepted request and a completed delivery are different stages.",
      "Keep the guest request open until delivery is confirmed. Log a restocking need separately if necessary.",
    ),
  ),
  scenario(
    "lost",
    rooms,
    "An item left behind",
    "You find a pair of headphones in the nightstand after a confirmed departure.",
    "Describe where to report a found item and how to document its transfer.",
    step(
      "This hotel has a designated lost-and-found lead. What happens first?",
      [
        "Report the find through the approved channel, including where and when you found it.",
        "Put it on your cart and mention it after lunch.",
        "Message the previous guest from your personal phone.",
      ],
      0,
      "Think about who is authorized to handle the item.",
      "Use the hotel’s lost-and-found process promptly. Record facts and let the designated team handle contact.",
    ),
    step(
      "The lead collects the headphones. Which note closes the handoff?",
      [
        "“Headphones missing.”",
        "“Found something on third floor.”",
        "“Headphones found in assigned nightstand at 11. Transferred to lost-and-found lead at 11:10 under the logged reference.”",
      ],
      2,
      "A teammate should be able to trace the transfer.",
      "The time, location, item, and receiving role create a clear record without sharing guest details with the wider team.",
    ),
  ),
  scenario(
    "inspection",
    rooms,
    "The final room check",
    "The bed is made, but you notice a torn curtain just before the inspector arrives.",
    "Walk through the final inspection and escalate a defect before release.",
    step(
      "What should you do with the defect?",
      [
        "Close the curtains so the tear is less visible.",
        "Document it through the property’s reporting process and alert the inspector.",
        "Finish your shift and let the guest report it.",
      ],
      1,
      "Who can decide whether a repair is needed first?",
      "Reporting the defect gives the inspector the information needed to decide on release. Follow local policy on repairs.",
    ),
    step(
      "A teammate asks if they can promise the room to the desk. Only an inspector can sign off here.",
      [
        "“Cleaning is complete. We’re waiting for an inspector to review the curtain.”",
        "“It’s ready because the bed is made.”",
        "“It will definitely be ready in five minutes.”",
      ],
      0,
      "Distinguish the completed work from the pending decision.",
      "Describe what you know and who owns the next decision. Let the inspector confirm when the room can be offered.",
    ),
  ),
  scenario(
    "mentor",
    lead,
    "Coaching a new hire",
    "A new receptionist keeps promising early entry before checking with you. The line is getting longer.",
    "Give private, specific feedback and observe the employee on a fresh example.",
    step(
      "How do you handle the immediate situation?",
      [
        "Correct the employee in front of the line so everyone understands the rule.",
        "Let the promise stand so the line keeps moving.",
        "Help confirm the guest’s options, then arrange a brief private conversation with the employee.",
      ],
      2,
      "Help the guest first and protect the employee’s dignity.",
      "Take care of the guest and explain what still needs approval. Give feedback privately while the example is fresh.",
    ),
    step(
      "What would make the coaching conversation useful?",
      [
        "“Let’s replay that arrival. What could you offer while you’re waiting for approval?”",
        "“Be more professional next time.”",
        "“Just read the whole handbook again.”",
      ],
      0,
      "Focus on the exact decision that caused trouble.",
      "Invite the employee to practice a better sentence. Explain how a promise before approval can create another service problem.",
    ),
    step(
      "They pass the practice scenario. What comes next?",
      [
        "Sign off immediately because the score is enough.",
        "Observe a different arrival and sign off when they handle the decision independently.",
        "Keep them off the desk for the rest of the week.",
      ],
      1,
      "Which option tells you what happens without coaching prompts?",
      "Look for independent performance on shift. Schedule a follow-up so you can check that the behavior lasts.",
    ),
  ),
  scenario(
    "handoff",
    lead,
    "Leading a shift handoff",
    "Two requests are still open, a new employee is arriving, and your team has five minutes before the next shift.",
    "Lead a short handoff with clear owners and follow-up times.",
    step(
      "What should the outgoing lead prepare?",
      [
        "An account of everything that happened today, in order.",
        "Open items in order of urgency, what has already been done and who should act next.",
        "A list of the people who made mistakes.",
      ],
      1,
      "The next shift needs enough context to take action.",
      "Lead with commitments and unresolved tasks. Use the approved private system for any necessary guest details.",
    ),
    step(
      "How do you know the handoff is understood?",
      [
        "You’ve posted the note.",
        "No one objected during the meeting.",
        "The incoming lead confirms each owner and the next update time.",
      ],
      2,
      "Look for active confirmation.",
      "Ask for a brief readback. It catches missed commitments while the outgoing team can still clarify them.",
    ),
  ),
  scenario(
    "recovery",
    lead,
    "A guest asks for a refund",
    "A delayed check-in has disrupted a guest’s afternoon. They want the full stay refunded.",
    "Clarify a service failure and explain the limits of your approval authority.",
    step(
      "How do you start?",
      [
        "“I’m sorry you lost that time. Can you walk me through what happened so I can review the options?”",
        "“I’m sure our staff already explained this.”",
        "“I’ll refund the entire stay now.”",
      ],
      0,
      "Understand the impact before selecting a remedy.",
      "Listen for the impact and verify the sequence of events. Check the property’s service recovery policy before making a commitment.",
    ),
    step(
      "A full refund is above your authority. What can you promise?",
      [
        "That accounting will approve the refund tomorrow.",
        "That you’ll escalate the request and provide an update at an agreed time.",
        "That an exception will appear automatically.",
      ],
      1,
      "Commit to an action you can personally carry out.",
      "Get the request to the authorized decision-maker, record the follow-up, and keep the guest informed even if a final decision is pending.",
    ),
  ),
  scenario(
    "rush",
    lead,
    "A short-staffed shift",
    "A team member called out. A group arrives soon, and your newest hire is still shadowing.",
    "Reassign priorities with appropriate supervision and check back with the team.",
    step(
      "How do you organize coverage?",
      [
        "Assign the entire desk to the new hire while you finish paperwork.",
        "Tell everyone to work faster and leave the plan unchanged.",
        "Pause lower-priority work, name an experienced desk lead and give the trainee a supervised task.",
      ],
      2,
      "Who can handle exceptions when the line grows?",
      "Protect supervision during a rush. Name the decision-maker and give the trainee a clearly bounded job.",
    ),
    step(
      "How do you keep the new plan working?",
      [
        "Set a short check-in, confirm everyone’s role and adjust coverage as the line changes.",
        "Wait until the next day to review the plan.",
        "Assume the group will arrive late.",
      ],
      0,
      "Conditions can change during the shift.",
      "Give people a time to regroup and a way to ask for help sooner. Review what worked after the rush.",
    ),
  ),
]
